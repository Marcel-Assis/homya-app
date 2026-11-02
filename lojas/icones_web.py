"""Os ícones da web (public/icons e public/favicon.ico), feitos do H da marca (SIMBOLO_H em src/components/Logo.tsx), como o ícone
padrão do app (o Preto, Gus 01/11): a aba do navegador, as páginas soltas (termos, privacidade) e o selo das notificações do Android,
que é só o desenho em branco sobre o transparente (o Android pinta o selo de uma cor só; um quadrado cheio vira um quadrado branco).
Rodar da raiz: python3 lojas/icones_web.py (precisa de Pillow)."""
from PIL import Image, ImageDraw

N = 1024
H = [(22, 22), (37, 22), (37, 44.75), (63, 44.75), (63, 22), (78, 22), (78, 78), (63, 78), (63, 65), (72.75, 55.25), (37, 55.25), (37, 78), (22, 78)]


def h(img, escala=1.0, cor=(255, 255, 255, 255)):
    ImageDraw.Draw(img).polygon([(N / 2 + (x * N / 100 - N / 2) * escala, N / 2 + (y * N / 100 - N / 2) * escala) for x, y in H], fill=cor)
    return img


# a aba do navegador: o quadrado preto de cantos redondos com o H branco (o mesmo de assets/images/favicon.png)
aba = Image.new('RGBA', (N, N), (0, 0, 0, 0))
ImageDraw.Draw(aba).rounded_rectangle((0, 0, N - 1, N - 1), radius=N * .2, fill=(0, 0, 0, 255))
h(aba)
aba.resize((32, 32), Image.LANCZOS).save('public/icons/favicon-32.png', optimize=True)
aba.save('public/favicon.ico', sizes=[(16, 16), (32, 32), (48, 48)])

# o selo das notificações: só o H, grande, em branco sobre o transparente
h(Image.new('RGBA', (N, N), (0, 0, 0, 0)), 1.25).resize((96, 96), Image.LANCZOS).save('public/icons/selo-96.png', optimize=True)

d = ' '.join(f'{"M" if i == 0 else "L"}{x} {y}' for i, (x, y) in enumerate(H)) + 'Z'
open('public/icons/logo.svg', 'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="20" fill="#000"/><path d="{d}" fill="#fff"/></svg>')
