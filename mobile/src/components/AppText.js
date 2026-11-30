import React from 'react';
import { Text as NativeText, TextInput as NativeTextInput, TouchableOpacity as NativeTouchableOpacity, StyleSheet } from 'react-native';
import { faNum, enNum } from '../num';
import { CONTROL } from '../theme';

const display = children => React.Children.map(children, child =>
  typeof child === 'string' || typeof child === 'number' ? faNum(child) : child);

// Localize rendered glyphs, never the source value used by APIs, links or copying.
export const Text = React.forwardRef(function Text({ children, accessibilityLabel, ...props }, ref) {
  return <NativeText {...props} ref={ref} accessibilityLabel={accessibilityLabel == null ? undefined : faNum(accessibilityLabel)}>{display(children)}</NativeText>;
});

export const TouchableOpacity = React.forwardRef(function TouchableOpacity({style,hitSlop,...props}, ref) {
  const flat=StyleSheet.flatten(style)||{};
  const height=flat.height??flat.minHeight, width=flat.width??flat.minWidth;
  const inset=typeof hitSlop==='number'?{top:hitSlop,bottom:hitSlop,left:hitSlop,right:hitSlop}:hitSlop||{};
  const horizontal=typeof width==='number'?Math.max(0,(CONTROL.minHeight-width)/2):0;
  const vertical=typeof height==='number'?Math.max(0,(CONTROL.minHeight-height)/2):0;
  return <NativeTouchableOpacity {...props} ref={ref} accessibilityRole={props.accessibilityRole||'button'}
    style={[{minWidth:width==null?CONTROL.minHeight:undefined,minHeight:height==null?CONTROL.minHeight:undefined},style]}
    hitSlop={{top:Math.max(inset.top||0,vertical),bottom:Math.max(inset.bottom||0,vertical),left:Math.max(inset.left||0,horizontal),right:Math.max(inset.right||0,horizontal)}}/>;
});

export const TextInput = React.forwardRef(function TextInput({ value, onChangeText, keyboardType, secureTextEntry, placeholder, ...props }, ref) {
  const numeric = !secureTextEntry && /^(number-pad|numeric|decimal-pad|phone-pad)$/.test(keyboardType || '') && typeof value === 'string';
  return <NativeTextInput {...props} placeholder={placeholder == null ? undefined : faNum(placeholder)} ref={ref} keyboardType={keyboardType} secureTextEntry={secureTextEntry}
    value={numeric ? faNum(value) : value}
    onChangeText={numeric && onChangeText ? text => onChangeText(enNum(text)) : onChangeText} />;
});
