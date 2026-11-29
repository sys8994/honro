"""Paint the small physical projectile atlas at 3x game size. Tips face right."""
from pathlib import Path
from PIL import Image, ImageDraw
im=Image.new('RGBA',(144,48))
d=ImageDraw.Draw(im)
# Fletching, ash shaft and dull iron broadhead. Arrow contact is the right tip.
d.polygon([(1,16),(12,18),(18,23),(33,23),(40,19),(47,24),(39,27),(32,25),(10,25),(1,31),(4,25)],fill='#302a22')
d.line([(4,24),(38,24)],fill='#ac936e',width=2)
d.polygon([(2,17),(11,19),(17,23),(10,23)],fill='#998e78')
d.polygon([(2,29),(10,25),(15,25),(9,28)],fill='#756e5e')
d.polygon([(35,23),(40,20),(47,24)],fill='#b0b2a2')
# Lacquered double-bulb travelling gourd, two lit shoulders, hemp binding and cork.
d.ellipse((53,16,77,36),fill='#302521')
d.ellipse((55,16,77,33),fill='#805339')
d.ellipse((57,17,70,25),fill='#a47a50')
d.ellipse((71,16,86,30),fill='#493426')
d.ellipse((73,16,85,26),fill='#97714a')
d.polygon([(83,19),(92,18),(93,23),(84,24)],fill='#443125')
d.line([(90,18),(91,22)],fill='#b49772',width=3)
d.line([(73,17),(76,30)],fill='#c6ac7c',width=2)
d.line([(74,29),(80,34),(77,38)],fill='#987a50',width=2)
# Carved stake, bevelled tip and two tied strips. Ground mark is drawn at planting.
d.polygon([(100,18),(107,16),(142,24),(133,28),(102,26)],fill='#332b23')
d.polygon([(101,19),(108,18),(141,24),(132,25),(102,23)],fill='#ac8e65')
d.line([(106,18),(105,26)],fill='#bab7a0',width=3)
d.line([(111,19),(110,26)],fill='#71694f',width=2)
d.line([(106,25),(107,32),(103,35)],fill='#765849',width=2)
out=Path(__file__).resolve().parents[1]/'assets/projectiles/physical.png'
im.save(out,optimize=True)
