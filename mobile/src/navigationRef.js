import { createNavigationContainerRef } from '@react-navigation/native';

export const navigationRef = createNavigationContainerRef();

const itemNavigation = new WeakMap();
export function navigateToItem(navigation, name, params) {
  if (!navigation?.navigate) return false;
  const now=Date.now(), last=itemNavigation.get(navigation);
  if(last!=null&&now-last<600)return false;
  itemNavigation.set(navigation,now);
  try { navigation.navigate(name,params); return true; }
  catch (_) { itemNavigation.delete(navigation); return false; }
}

export function navigate(name, params) {
  if (navigationRef.isReady()) {
    navigationRef.navigate(name, params);
  }
}
