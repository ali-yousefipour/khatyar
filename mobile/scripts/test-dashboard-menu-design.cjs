const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const dashboard = fs.readFileSync(path.resolve(__dirname, '../src/screens/DashboardScreen.js'), 'utf8');
const tiles = fs.readFileSync(path.resolve(__dirname, '../src/components/DashboardTiles.js'), 'utf8');
const drawer = fs.readFileSync(path.resolve(__dirname, '../src/DrawerMenuScreen.js'), 'utf8');

const cards = dashboard.match(/const MENU = \[([\s\S]*?)\];/)?.[1] || '';
const mapping = dashboard.match(/const MENU_ICONS = \{([\s\S]*?)\};/)?.[1] || '';
const cardRoutes = [...cards.matchAll(/\br:\s*'([^']+)'/g)].map(m => m[1]);
const iconRoutes = [...mapping.matchAll(/"([^"]+)":\s*"[^"]+"/g)].map(m => m[1]);
assert.equal(cardRoutes.length, 35, 'Three validity cards are intentionally consolidated into one');
assert.equal(new Set(cardRoutes).size, 35, 'Each dashboard route should be unique');
assert.ok(cards.includes('اعتبار تاکسیرانان و ناوگان') && !cardRoutes.includes('ExpTaxi') && !cardRoutes.includes('ExpOplic'), 'The unified validity card replaces both legacy validity entries');
for (const route of cardRoutes) assert.ok(iconRoutes.includes(route), `Missing vector icon for ${route}`);
assert.doesNotMatch(cards, /icon3d:|glyph:/, 'All menu tiles must use one scalable vector icon family');
assert.match(dashboard, /\['favorites', 'موارد دلخواه'\]/, 'Favorites tab must exist');
assert.doesNotMatch(dashboard, /\['general', 'عمومی'\]/, 'Old category tabs should be removed');
assert.match(dashboard, /favoriteRoutes\.includes\(m\.r\)/, 'Favorites must be restricted to accessible cards');
assert.match(dashboard, /dashboard-favorites:v1:/, 'Favorites must be scoped by account');
assert.match(dashboard, /const cols = width >= 900 \? 4 : width >= 600 \? 3 : 2/, 'Phone dashboard needs two compact columns regardless of system font size');
assert.match(tiles, /compactTool:/, 'Narrow dashboard cards must use a compact layout');
assert.match(dashboard, /rankCountFor/, 'Rank insignia must be derived from user role');
assert.match(dashboard, /label=\{m\.t\}/, 'Every tool must receive its actual label');
assert.match(tiles, /accessibilityLabel=\{label\}/, 'Every tool must expose its label');
assert.match(dashboard, /menuTab: \{ minHeight: 48,width:48/, 'Favorites icon needs a 48dp touch target');
assert.match(dashboard, /orderBtn: \{ width:48,[^\n]*minHeight:48/, 'Sort icon needs a 48dp touch target');
assert.match(dashboard, /routeAllowed\(m\.r\)/, 'New visual components must still respect role access, including legacy validity permission aliases');

const itemRoutes = [...(drawer.match(/const ITEMS = \[([\s\S]*?)\];/)?.[1] || '').matchAll(/\['([^']+)'/g)].map(m => m[1]);
const sections = drawer.match(/const MENU_SECTIONS = \[([\s\S]*?)\];/)?.[1] || '';
for (const route of [...itemRoutes, 'SendQueue']) assert.ok(sections.includes(`'${route}'`), `Drawer section omitted ${route}`);
assert.match(drawer, /roleAppAccess\.includes\(route\)/, 'Drawer must continue to filter unauthorized links');
assert.match(drawer, /paddingTop:insets\.top\+14/, 'Drawer header should honor the status bar safe area');
assert.match(drawer, /roleAccessError/, 'Drawer needs a recoverable network-error state');
// Compact dashboard UX regression guards: no oversized shortcuts or always-open KPI cards.
for (const snippet of [
  "const [statsExpanded, setStatsExpanded] = useState(false)",
  "const [clockNow, setClockNow] = useState(() => new Date())",
  "clockNow.getHours() < 19 ? 'عصر بخیر'",
  ": 'شب بخیر'",
  "greeting}",
  "style={s.profileInfoRow}",
  "todayFaLong()",
  "weatherPresentation(weather.weather_code",
  "statsExpanded && <View style={s.kpis}>",
  "accessibilityState={{expanded:statsExpanded}}",
  "style={s.toolbarControls}",
  "setOrderModal(true)",
  "setMenuTab(value=>value==='favorites'?'all':'favorites')",
]) assert.ok(dashboard.includes(snippet), `Dashboard: missing ${snippet}`);
assert.match(dashboard, /quickActionIcon: \{ height:37/, 'Shortcut icons must be compact');
assert.match(dashboard, /shortcutWidth=Math\.min\(112,Math\.max\(72,Math\.ceil\(72\*fontScale\)\)\)/, 'Shortcut width adapts to native text scale instead of splitting cache label');
assert.doesNotMatch(dashboard,/maxFontSizeMultiplier=/,'Dashboard must respect the selected system text size');
assert.match(dashboard, /quickActions: \{ flexDirection:'row', flexWrap:'wrap', justifyContent:'flex-start'/, 'Shortcuts must be left packed without space-between');
assert.match(dashboard, /setProfileRank\(/, 'Dashboard must load rank from full server profile');
assert.match(dashboard, /searchBox: \{ flex: 1, minWidth: 0, minHeight: 48/, 'Search flexes beside compact icon buttons');
const toolsToolbar = dashboard.slice(dashboard.indexOf('<View style={s.toolbarControls}>'), dashboard.indexOf('</View>{visibleMenu.length ?'));
assert.ok(toolsToolbar.indexOf('style={s.searchBox}') < toolsToolbar.indexOf('style={[s.menuTab,') && toolsToolbar.indexOf('style={[s.menuTab,') < toolsToolbar.indexOf('style={s.orderBtn}'), 'Search, favorites and sort must share one toolbar');
assert.ok(toolsToolbar.includes("name={menuTab==='favorites'?'star':'star-outline'}"), 'Favorites must use a star icon');
assert.ok(toolsToolbar.includes('name="sort"'), 'Sort must use an icon');
assert.ok(!toolsToolbar.includes('<Text '), 'Toolbar buttons must not have visible text labels');

const app = fs.readFileSync(path.resolve(__dirname, '../App.js'), 'utf8');
const config = fs.readFileSync(path.resolve(__dirname, '../app.config.js'), 'utf8');
const systemPlugin = fs.readFileSync(path.resolve(__dirname, '../plugins/withSystemNavigationContrast.js'), 'utf8');
assert.match(app, /paddingTop:android\?insets\.top:0/, 'Root must avoid overlapping Android status icons');
assert.match(app, /Math\.max\(insets\.bottom,18\)/, 'System navigation requires reserved contrast space');
assert.match(config, /withSystemNavigationContrast/, 'Android config must enable navigation contrast plugin');
assert.match(systemPlugin, /android:navigationBarColor', '#073d35'/, 'System navigation bar must use a contrasting dark surface');
assert.match(systemPlugin, /android:windowLightNavigationBar', 'false'/, 'Navigation controls must use light icons');
for (const rule of ['android:windowLightNavigationBar', 'android:navigationBarColor', 'android:enforceNavigationBarContrast']) {
  assert.ok(systemPlugin.includes(rule), `Android navigation theme missing ${rule}`);
}
const help=fs.readFileSync(path.resolve(__dirname,'../src/screens/HelpScreen.js'),'utf8');
for(const topic of ['فیلترهای پیشرفته گزارشات','آمار فعالیت من','درجه یا اطلاعات نامشخص','دکمه‌های Back، Home و Recent','انتخاب گیرنده و رونوشت'])assert.ok(help.includes(topic),`Help missing: ${topic}`);
console.log('PASS dashboard compact UX and Android navigation contrast contracts');
console.log('PASS dashboard/menu redesign: responsive cards, favorites, rank labels, role-scoped drawer');
