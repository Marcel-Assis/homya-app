# Fontes do desenho da Mya

Os protótipos em HTML que geraram os prints e os vídeos aprovados pelo Gus em 10/12/2026. O guia é [docs/product/padroes/mya.md](../../product/padroes/mya.md).
Servem para estudar mudanças (formas, cores, enfeites novos) antes de passar para `src/components/ui/mya/`.

| Arquivo | O que é |
|---|---|
| `seixo-final.html` | O Seixo com brilho: os 5 momentos animados e a grade das variações (`svg(p, v, id)`, `st(nome, t)`) |
| `mya-lib-casa.js` | A mesma Mya como biblioteca, nas cores finais (da cor da casa, 04:21Z) |
| `mya-lib-coral.js` | A versão com coral, rosa e roxo (trocada pela cor da casa): `window.mya(px, {v, e, t, claro, crop})` |
| `mya-lib.js` | A versão anterior, com o laranja do Firefox (antes do coral) |
| `mya-coral.html` | Antes e depois do laranja para o coral (print 12) |
| `mya-perso.html` | A tela Sua Mya (print 11) |
| `envio.html` | A Mya como botão de enviar (print 14) |
| `fala.html` | A fala transcrita (print 15) |
| `mya4.html`, `mya5.html` | Opções descartadas (formas do Seixo), só como histórico |
| `anim.js`, `vid.js` | Tiram os quadros com o Playwright para virar vídeo |
| `prints/` | Os prints aprovados (8 a 15 e as variações 9b) |

Para gerar de novo: copie esta pasta para `/tmp/rd/site/` (o caminho que os scripts usam), rode `node anim.js um 30 1` e junte os quadros com
`ffmpeg -framerate 30 -i %04d.png -c:v libx264 -pix_fmt yuv420p saida.mp4`. Os vídeos aprovados estão no Library do projeto (project-files/mya/videos).

Os números do protótipo viraram `src/components/ui/mya/pose.ts`; no app, o desfoque do SVG foi trocado por degradês redondos e traços largos
transparentes, que o celular desenha igual em todo lugar.
