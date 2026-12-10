export default function buildComponentKeys(){

  const componentKeys = new WeakMap();
  let nextComponentKey = 0;

  const getComponentKey = (component, componentType) => {
      if (!componentKeys.has(component)) {
        nextComponentKey += 1;
        componentKeys.set(component, componentType + nextComponentKey);
      }
      return componentKeys.get(component);
  };

  return {
    componentKeys,
    nextComponentKey,
    getComponentKey
  };

}
