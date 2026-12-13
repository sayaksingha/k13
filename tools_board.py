# Tiles the 9 storyboard stills into STORYBOARD.jpg with shot number, framing, duration and line under each.
import sys
from PIL import Image, ImageDraw, ImageFont
D = sys.argv[1]
SH = [
 ("Shot 0.2-0.4 · INS register → title", "push-in · 10 s", "Narrator: \"Aur ek purana register... jisme aaj bhi ek line khaali hai.\""),
 ("Shot 1.4 · C Devendra", "snap zoom · 2 s", "Devendra: \"Meghmallar Hotel 28 saal pehle jal chuka hai!\""),
 ("Shot 2.1 · F car interior, all four", "slight sway · 8 s", "Rahul: \"Pehle batao, dinner kahan hai?\""),
 ("Shot 3.2 · M Harinath, OTS Arnab", "static (bulb swings) · 4 s", "Harinath: \"Pahadon mein waqt dheere chalta hai, sahab.\""),
 ("Shot 4.10 · W the fifth chair", "hard cut, then 1 s black · 3 s", "Ayon: \"Kitne buddhe ho gaye tum log.\""),
 ("Shot 5.7 · the mirror opens (native move)", "rush zoom into the portal · 4 s", "Ayon: \"Tumhe yaad nahi? Chalo... main yaad dilaata hoon.\""),
 ("Shot 6.2 · 1998, signature shot", "same framing, palette swap · 10 s", "Rahul: \"Main kitna patla tha yaar.\""),
 ("Shot 7.5 · OTS into the mirror", "slow push-in · 6 s", "Harinath: \"Yahan... koi check out nahi karta.\""),
 ("Shot 10.4-10.5 · the door, the message", "INS + OTS phone · 4 s", "(silence) · backward feet under the door"),
]
tw, th, cap, pad = 800, 450, 118, 24
cols, rows = 3, 3
W = cols * tw + (cols + 1) * pad; H = 120 + rows * (th + cap) + (rows + 1) * pad
img = Image.new('RGB', (W, H), (28, 19, 38)); dr = ImageDraw.Draw(img)
def font(sz, bold=True):
    for f in (D + '/fonts/Baloo2.ttf', 'C:/Windows/Fonts/segoeuib.ttf' if bold else 'C:/Windows/Fonts/segoeui.ttf', 'C:/Windows/Fonts/arialbd.ttf'):
        try: return ImageFont.truetype(f, sz)
        except Exception: pass
    return ImageFont.load_default()
dr.text((pad, 30), "KAMRA NUMBER 13 · STORYBOARD (9 key shots, drawn with the film's own code)", fill=(242, 179, 61), font=font(44))
for i, (a, b, c) in enumerate(SH):
    r, k = divmod(i, cols); x = pad + k * (tw + pad); y = 120 + pad + r * (th + cap + pad)
    im = Image.open(f"{D}/stills/shot_{i + .5}.jpg").resize((tw, th), Image.LANCZOS); img.paste(im, (x, y))
    dr.text((x, y + th + 8), a, fill=(240, 232, 216), font=font(27))
    dr.text((x, y + th + 44), b, fill=(159, 244, 255), font=font(23, False))
    dr.text((x, y + th + 76), c, fill=(200, 190, 210), font=font(21, False))
img.save(f"{D}/STORYBOARD.jpg", quality=90); print(f"{D}/STORYBOARD.jpg", img.size)
