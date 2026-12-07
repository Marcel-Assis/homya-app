"""Os ícones alternativos do app (Eu › Aparência › Ícone do app), feitos do H da marca (SIMBOLO_H em src/components/Logo.tsx).
Para cada ícone: o do iPhone (1024, sem transparência), a frente e o fundo do ícone adaptável do Android e a prévia da grade.
Identidade Suave (Gus 01/11): as cores de destaque lisas, o branco quente com o brilho do alto e a Noite; nada dentro do H.
Rodar da raiz: python3 lojas/icones.py (precisa de Pillow e numpy)."""
import numpy as np
from PIL import Image, ImageDraw

N = 1024
PASTA = 'assets/images/icones/'
H = [(22, 22), (37, 22), (37, 44.75), (63, 44.75), (63, 22), (78, 22), (78, 78), (63, 78), (63, 65), (72.75, 55.25), (37, 55.25), (37, 78), (22, 78)]
cor = lambda c: tuple(int(c[i:i + 2], 16) for i in (1, 3, 5))
BRANCO, PRETO = (255, 255, 255), (0, 0, 0)
QUENTE, NOITE = cor('#FEFCFB'), cor('#0A1128')
# as cores de destaque do app (PALETAS em src/tema/tokens.ts, Gus 01/11); o verde do ícone fica entre o claro e o escuro
DESTAQUES = [('Indigo', '#545CE7'), ('Verde', '#1F8A7A'), ('Rosa', '#C96480'), ('Azul', '#0570A5'), ('Violeta', '#874FBD'), ('Grafite', '#656A76')]
# o brilho do alto das telas (luz-1..3 em tokens.ts): azul à esquerda, amarelo no meio, rosa à direita; no escuro, os da Noite
LUZ_CLARA = [(.05, 0, .75, cor('#DDE3FF')), (.5, -.05, .7, cor('#FFEBC4')), (.98, .05, .7, cor('#FFE0E8'))]
LUZ_ESCURA = [(.05, 0, .8, cor('#24306E')), (.5, -.05, .7, cor('#1E2D5C')), (.98, .05, .75, cor('#2E2756'))]


def luz(base, luzes, android=False):
    """o fundo com o brilho no alto, como o LuzDoAlto das telas: cada luz some devagar do centro para fora"""
    y, x = np.mgrid[0:N, 0:N] / N
    if android:  # o Android corta o ícone: só os 66% do meio aparecem, então o brilho encolhe para dentro
        x, y = (x - .17) / .66, (y - .17) / .66
    img = np.ones((N, N, 3)) * np.array(base, float)
    for cx, cy, r, c in luzes:
        a = np.clip(1 - np.sqrt((x - cx) ** 2 + (y - cy) ** 2) / r, 0, 1) ** 1.6
        img = img * (1 - a[..., None]) + np.array(c, float) * a[..., None]
    return Image.fromarray(img.clip(0, 255).astype('uint8'))


# id (o nome nativo), fundo (cor lisa ou (base, luzes)), cor do H; o Preto é o ícone padrão do app.json e não entra aqui (Gus 01/11)
ICONES = [('Branco', BRANCO, PRETO)]
ICONES += [(f'Suave{n}', (QUENTE, LUZ_CLARA), cor(h)) for n, h in DESTAQUES]
ICONES += [(n, cor(h), BRANCO) for n, h in DESTAQUES]
ICONES += [('Noite', (NOITE, LUZ_ESCURA), cor('#8C93FF')), ('NoiteAzul', (NOITE, LUZ_ESCURA), cor('#19AFFE')), ('NoiteVioleta', (NOITE, LUZ_ESCURA), cor('#BE85F9'))]


def fundo(f, android=False):
    if isinstance(f[0], int):
        return Image.new('RGB', (N, N), f)
    return luz(*f, android=android)


nome_fundo = lambda nome: 'suave' if nome.startswith('Suave') else 'noite' if nome.startswith('Noite') else nome.lower()


def com_h(img, letra, escala=1.0):
    d = ImageDraw.Draw(img)
    d.polygon([(N / 2 + (x * N / 100 - N / 2) * escala, N / 2 + (y * N / 100 - N / 2) * escala) for x, y in H], fill=letra)
    return img


# o Preto (o H no preto) é o padrão de novo (Gus 07/12/2026, DEC-M-052): só a prévia dele sai daqui
for nome, f, letra in ICONES + [('Preto', PRETO, BRANCO)]:
    base = com_h(fundo(f), letra)
    if nome != 'Preto':
        base.save(f'{PASTA}{nome.lower()}.png', optimize=True)
        if not isinstance(f[0], int):  # a cor lisa vai como backgroundColor no app.json
            # o fundo é o mesmo em todos os Suaves e em todas as Noites: um arquivo só para cada (suave-fundo, noite-fundo)
            fundo(f, android=True).save(f'{PASTA}{nome_fundo(nome)}-fundo.png', optimize=True)
        # a frente do Android: o H no tamanho do ícone adaptável de hoje (android-icon-foreground.png)
        com_h(Image.new('RGBA', (N, N), (0, 0, 0, 0)), letra + (255,), .658).save(f'{PASTA}{nome.lower()}-frente.png', optimize=True)
    base.resize((180, 180), Image.LANCZOS).save(f'{PASTA}{nome.lower()}-previa.png', optimize=True)
