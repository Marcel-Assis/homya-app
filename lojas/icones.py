"""Os ícones alternativos do app (Eu › Aparência › Ícone do app), feitos do H da marca (SIMBOLO_H em src/components/Logo.tsx).
Para cada ícone: o do iPhone (1024, sem transparência), a frente e o fundo do ícone adaptável do Android e a prévia da grade.
O sol é o da capa (src/components/ui/Sol.tsx): luz desfocada que some aos poucos, nunca dentro do H.
Rodar da raiz: python3 lojas/icones.py (precisa de Pillow e numpy)."""
import numpy as np
from PIL import Image, ImageDraw

N = 1024
PASTA = 'assets/images/icones/'
H = [(22, 22), (37, 22), (37, 44.75), (63, 44.75), (63, 22), (78, 22), (78, 78), (63, 78), (63, 65), (72.75, 55.25), (37, 55.25), (37, 78), (22, 78)]
QUEDA = [(0, 1), (.2, .95), (.38, .8), (.52, .58), (.66, .34), (.8, .14), (.92, .04), (1, 0)]
cor = lambda c: tuple(int(c[i:i + 2], 16) for i in (1, 3, 5))
INDIGO, MAGENTA, AMEIXA, LARANJA = cor('#5D1AFF'), cor('#D939BD'), cor('#4D0F66'), cor('#FF9129')
BRANCO, PRETO = (255, 255, 255), (0, 0, 0)


def sol(paradas, cx, cy, rx, ry):
    """o fundo preto com a luz: a cor muda devagar do centro para a borda e a força cai como na capa"""
    y, x = np.mgrid[0:N, 0:N] / N
    d = np.sqrt(((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2)
    c = np.stack([np.interp(d, [p[0] for p in paradas], [p[1][i] for p in paradas]) for i in range(3)], -1)
    a = np.interp(d, [q[0] for q in QUEDA], [q[1] for q in QUEDA])[..., None]
    return Image.fromarray(np.clip(c * a, 0, 255).astype('uint8'))


SOL = [(0, LARANJA), (.3, MAGENTA), (.6, INDIGO), (1, INDIGO)]
NOITE = [(0, MAGENTA), (.45, INDIGO), (1, INDIGO)]
# o Android corta o ícone num círculo ou num quadrado de canto: só os 66% do meio aparecem, então o sol encolhe para dentro
dentro = lambda cx, cy, rx, ry: (.17 + cx * .66, .17 + cy * .66, rx * .66, ry * .66)

# id (o nome nativo), fundo (cor ou sol), cor do H; o Preto é o ícone padrão do app.json e não entra aqui
ICONES = [
    ('Branco', BRANCO, PRETO),
    ('Sol', (SOL, (.45, 1.15, .85, .95)), BRANCO),
    ('Noite', (NOITE, (.5, 1.15, .9, 1.0)), BRANCO),
    ('Indigo', cor('#501BE3'), BRANCO),
    ('Magenta', cor('#A8248F'), BRANCO),
    ('Ameixa', AMEIXA, BRANCO),
    ('Laranja', LARANJA, PRETO),
]


def fundo(f, android=False):
    if isinstance(f[0], int):
        return Image.new('RGB', (N, N), f)
    paradas, pos = f
    return sol(paradas, *(dentro(*pos) if android else pos))


def com_h(img, letra, escala=1.0):
    d = ImageDraw.Draw(img)
    d.polygon([(N / 2 + (x * N / 100 - N / 2) * escala, N / 2 + (y * N / 100 - N / 2) * escala) for x, y in H], fill=letra)
    return img


for nome, f, letra in ICONES + [('Preto', PRETO, BRANCO)]:
    base = com_h(fundo(f), letra)
    if nome != 'Preto':
        base.save(f'{PASTA}{nome.lower()}.png', optimize=True)
        if not isinstance(f[0], int):  # a cor lisa vai como backgroundColor no app.json
            fundo(f, android=True).save(f'{PASTA}{nome.lower()}-fundo.png', optimize=True)
        # a frente do Android: o H no tamanho do ícone adaptável de hoje (android-icon-foreground.png)
        com_h(Image.new('RGBA', (N, N), (0, 0, 0, 0)), letra + (255,), .658).save(f'{PASTA}{nome.lower()}-frente.png', optimize=True)
    base.resize((180, 180), Image.LANCZOS).save(f'{PASTA}{nome.lower()}-previa.png', optimize=True)
