import { useEffect, useMemo, useRef } from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';
import { WebView } from 'react-native-webview';
import { useBrand } from '../lib/brand';
import { LIQUIDE_JS } from '../lib/liquideSource';

/**
 * Forme rouge liquide Callikoe (même dessin que le site et les consoles), en fond d'écran.
 * shape : 0 rond · 1 combiné · 2 smartphone · 3 flèche · 4 pointillés vers un rond · 5 barres
 * place : [x, y, taille] — x et y de 0 à 1 dans la zone, taille ≈ 0,1 à 0,5.
 * Mise à jour de la source : node -e '…' (voir src/lib/liquideSource.ts).
 */
type Props = { shape: number; place: [number, number, number]; style?: ViewStyle };

const hexToRgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

export default function Liquid({ shape, place, style }: Props) {
  const ref = useRef<WebView>(null);
  const brand = useBrand();
  const color = hexToRgb(brand.primary || '#d8141c');
  const html = useMemo(() => `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1">
<style>html,body{margin:0;height:100%;background:#0c0c0f;overflow:hidden}canvas{width:100vw;height:100vh;display:block}</style></head>
<body><canvas id="c"></canvas><script>${LIQUIDE_JS}
var L=mountLiquid(document.getElementById('c'),{color:${JSON.stringify(color)},glow:.35});
window.cx=function(s,x,y,k){if(L){L.setShape(s);L.place(x,y,k);}};window.cx(${shape},${place.join(',')});
</script></body></html>`, [color.join()]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    ref.current?.injectJavaScript(`window.cx&&window.cx(${shape},${place.join(',')});true;`);
  }, [shape, place.join()]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <View style={[StyleSheet.absoluteFill, style]} pointerEvents="none">
      <WebView ref={ref} source={{ html }} originWhitelist={['*']} style={styles.web} scrollEnabled={false}
        javaScriptEnabled androidLayerType="hardware" containerStyle={styles.web} />
    </View>
  );
}

const styles = StyleSheet.create({ web: { flex: 1, backgroundColor: '#0c0c0f' } });
