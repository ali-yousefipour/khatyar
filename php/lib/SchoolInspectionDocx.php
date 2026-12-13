<?php
/** Fill the approved FR-059-297 package; all non-document parts remain untouched. */
final class SchoolInspectionDocx {
    private const W='http://schemas.openxmlformats.org/wordprocessingml/2006/main';
    private const W14='http://schemas.microsoft.com/office/word/2010/wordml';
    private const SHA='06cd3b2bb917ca25ae264904bcaff48cb37c1a3e74201cd48914b065596c2615';
    public static function validTemplate(string $bytes): bool {
        return strlen($bytes)===271028 && hash_equals(self::SHA,hash('sha256',$bytes));
    }
    private static function fa($s): string {
        return strtr((string)$s,['0'=>'۰','1'=>'۱','2'=>'۲','3'=>'۳','4'=>'۴','5'=>'۵','6'=>'۶','7'=>'۷','8'=>'۸','9'=>'۹']);
    }
    private static function normalize($s): string {
        return trim(str_replace(['ي','ك','‌'],['ی','ک',' '],(string)$s));
    }
    public static function cells(array $row): array {
        $cells=array_fill(0,17,'');
        $plate=self::fa(trim(implode(' ',[$row['plate_two']??'',$row['plate_letter']??'',$row['plate_three']??'','ایران',$row['plate_region_code']??''])));
        if(empty($row['plate_two'])&&empty($row['plate_three']))$plate='';
        $count=isset($row['passenger_count'])?self::fa($row['passenger_count']):'';
        $violations=array_map([self::class,'normalize'],$row['violations']??[]);
        $has=static function(array $titles)use($violations):bool{foreach($titles as $title)if(in_array($title,$violations,true))return true;return false;};
        $extra=$has(['سرنشین اضافی','تعداد نفرات بیش از ظرفیت خودرو']);
        $mismatch=$has(['عدم مطابقت راننده با نوع سرویس','عدم مطابقت راننده با نوع سرویس *']);
        $mixed=$has(['سرویس مختلط','تخلف سرویس مختلط']);
        $cert=$row['certificate_status']??'';
        if($cert==='معتبر'){
            $cells[0]=(string)($row['company_name']??'');$cells[1]=$plate;
            $cells[2]=(string)($row['vehicle_type']??'');
            $cells[3]=$has(['عدم اعتبار معاینه فنی'])?'×':'';
            $cells[4]='✓';$cells[5]='';$cells[6]=$extra?'×':'';
            $cells[7]=$count;$cells[8]='';$cells[9]=$mixed?'×':'';$cells[10]=$mismatch?'×':'';
        }else{
            // The form's nonlicensed side includes drivers without a valid certificate.
            // Unknown status is not a confirmed violation; do not mark any compliance field.
            $cells[11]=$plate;
            $cells[12]=trim(($row['vehicle_type']??'').' / '.($row['vehicle_color']??''),' /');
            $cells[13]=self::fa($row['educational_district']??'');
            $cells[14]=(string)($row['school_name']??'');
            $cells[15]=$extra?'×':'';$cells[16]=$mismatch?'×':'';
        }
        return $cells;
    }
    private static function query(DOMXPath $xp,string $expression,DOMNode $node): DOMNodeList {
        $result=$xp->query($expression,$node);if($result===false)throw new RuntimeException('Invalid template XPath');return $result;
    }
    private static function fill(DOMDocument $doc,DOMXPath $xp,DOMElement $row,array $values): void {
        $cells=self::query($xp,'./w:tc|./w:sdt',$row);
        if($cells->length!==17)throw new RuntimeException('Unexpected form columns');
        foreach($cells as $i=>$cell){
            $texts=self::query($xp,'.//w:t',$cell);$first=$texts->item(0);
            if(!$first)throw new RuntimeException('Missing form text');
            $value=(string)($values[$i]??'');
            // Preserve an unchecked checkbox for unknown/unrecorded violations.
            if($cell->localName==='sdt'){
                if($value==='')continue;
                // The original controls use checkbox states; a recorded violation is checked.
                foreach(self::query($xp,'.//w14:checked',$cell) as $checked)$checked->setAttributeNS(self::W14,'w14:val','1');
                $value='☒';
            }else{
                foreach(self::query($xp,'.//w:showingPlcHdr',$cell) as $flag)$flag->parentNode->removeChild($flag);
                foreach(self::query($xp,'.//w:rStyle[@w:val="PlaceholderText"]',$cell) as $style)$style->parentNode->removeChild($style);
            }
            $first->textContent=$value;
            for($k=1;$k<$texts->length;$k++)$texts->item($k)->textContent='';
        }
    }
    public static function build(string $template,array $records): string {
        if(!self::validTemplate($template)||!$records||count($records)>2000)throw new InvalidArgumentException('Invalid template or record count');
        $file=tempnam(sys_get_temp_dir(),'ssv-docx-');if($file===false)throw new RuntimeException('Temporary file unavailable');
        $zip=new ZipArchive();$opened=false;
        try{
            if(file_put_contents($file,$template)!==strlen($template))throw new RuntimeException('Template write failed');
            if($zip->open($file)!==true)throw new RuntimeException('Template ZIP invalid');$opened=true;
            $xml=$zip->getFromName('word/document.xml');if(!is_string($xml))throw new RuntimeException('Document XML missing');
            $doc=new DOMDocument();$doc->preserveWhiteSpace=true;
            if(!$doc->loadXML($xml,LIBXML_NONET))throw new RuntimeException('Invalid document XML');
            $xp=new DOMXPath($doc);$xp->registerNamespace('w',self::W);$xp->registerNamespace('w14',self::W14);
            $body=$xp->query('/w:document/w:body')->item(0);$table=$xp->query('/w:document/w:body/w:tbl')->item(0);
            if(!$body||!$table||self::query($xp,'./w:tr',$table)->length!==14)throw new RuntimeException('Unexpected form structure');
            $section=self::query($xp,'./w:sectPr',$body)->item(0);if(!$section)throw new RuntimeException('Section missing');
            // Preserve every body node, including required layout paragraphs.
            $prototype=[];foreach($body->childNodes as $node)if($node!==$section)$prototype[]=$node->cloneNode(true);
            while($body->firstChild&&$body->firstChild!==$section)$body->removeChild($body->firstChild);
            // Group by day and inspector to keep the daily form's meaning. Preserve input order within each group.
            $groups=[];foreach($records as $record){$key=json_encode([$record['violation_date']??'',$record['inspector_user_id']??'']);$groups[$key][]=$record;}
            $page=0;$controlId=100000;
            foreach($groups as $group)foreach(array_chunk($group,11) as $chunk){
                if($page++){
                    $p=$doc->createElementNS(self::W,'w:p');$r=$doc->createElementNS(self::W,'w:r');$br=$doc->createElementNS(self::W,'w:br');$br->setAttributeNS(self::W,'w:type','page');$r->appendChild($br);$p->appendChild($r);$body->insertBefore($p,$section);
                }
                foreach($prototype as $node){
                    $copy=$node->cloneNode(true);$body->insertBefore($copy,$section);
                    if($copy instanceof DOMElement&&$copy->localName==='tbl'){
                        $rows=self::query($xp,'./w:tr',$copy);
                        for($n=0;$n<11;$n++)self::fill($doc,$xp,$rows->item($n+3),isset($chunk[$n])?self::cells($chunk[$n]):array_fill(0,17,''));
                        foreach(self::query($xp,'.//w:sdtPr/w:id',$copy) as $id)$id->setAttributeNS(self::W,'w:val',(string)++$controlId);
                    }
                }
            }
            if(!$zip->addFromString('word/document.xml',$doc->saveXML()))throw new RuntimeException('Document update failed');
            if(!$zip->close())throw new RuntimeException('Document ZIP close failed');$opened=false;
            $result=file_get_contents($file);if($result===false)throw new RuntimeException('Document read failed');return $result;
        }finally{if($opened)$zip->close();@unlink($file);}
    }
}
