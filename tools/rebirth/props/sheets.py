"""Layout of the shared texture sheets: pixel rows/columns and their size in metres."""
# fibre sheet 2048 x 1024: bands tile along u. name: (first row, end row, wrap padding)
FIBRE = dict(rope=(0, 160, 8), gamani=(160, 608, 0), basket=(608, 928, 0), straw=(928, 1024, 4))
FIBRE_SIZE = (2048, 1024)
# wood sheet 2048: two grain columns (grain along v), four end-grain cells in the last quarter
WOOD_M = 1.07          # metres per full sheet
WOOD_COL = .375
# bark sheet 1536 x 1024: bark window (tiles both ways), two log ends, riven wood strip (tiles along v)
BARK_W, BARK_M = .5, 1.0
BARK_END = (.5, 1 / 3)       # u start, u width of the end-grain cells
BARK_SPLIT = (5 / 6, 1 / 6)
# relic sheet 2048: left half = jangseung (relic.py); right half cells as (x0, y0, x1, y1) px
RELIC = dict(post=(0, 0, 1024, 2048), wall=(1024, 0, 2048, 640), beam=(1024, 640, 2048, 768), giwa=(1024, 768, 1536, 1024), talisman=(1536, 768, 1664, 1024),
             pages=(1024, 1024, 1536, 1408), cover=(1536, 1024, 1792, 1408), sign=(1024, 1408, 2048, 1728), hanji=(1024, 1728, 1280, 1984),
             pepper=(1280, 1728, 1344, 1984), wax=(1344, 1728, 1472, 1856), ink=(1344, 1856, 1472, 1984), brush=(1472, 1728, 1536, 1984), tail=(1664, 768, 2048, 1024),
             bowl=(1792, 1024, 2048, 1280), iron=(1024, 1984, 1280, 2048), grain=(1792, 1280, 2048, 1408), ochre=(1536, 1728, 1664, 1984), talisman2=(1664, 1728, 1792, 1984), dark=(1792, 1728, 2048, 1984))


def cell(name, inset=2, size=2048):
    x0, y0, x1, y1 = RELIC[name]
    return ((x0 + inset) / size, 1 - (y1 - inset) / size, (x1 - inset) / size, 1 - (y0 + inset) / size)   # u0 v0 u1 v1, v up
