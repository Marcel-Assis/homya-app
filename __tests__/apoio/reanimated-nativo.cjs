/* o Reanimated 4 como no aparelho, só no que importa ao estilo: o componente animado tira o estilo animado (o que tem
   viewDescriptors) antes de desenhar, e um objeto que o tenha vira {} (AnimatedComponent.native.tsx, filterOutAnimatedStyles) */
module.exports = (() => {
  const React = require('react');
  const filtra = (s) => (!s ? s : Array.isArray(s) ? s.filter((x) => !(x && 'viewDescriptors' in x)).map(filtra) : s.viewDescriptors ? {} : s);
  return {
    __esModule: true,
    default: { createAnimatedComponent: (C) => (p) => React.createElement(C, { ...p, style: filtra(p.style) }), View: 'View' },
    Easing: { out: () => 0, cubic: 0 },
    FadeIn: { duration: () => ({}) },
    useAnimatedStyle: () => ({ viewDescriptors: { set: true }, initial: { value: { transform: [{ scale: 1 }] } } }),
    useSharedValue: (v) => ({ value: v }),
    withSpring: (v) => v,
    withTiming: (v) => v,
  };
})();
