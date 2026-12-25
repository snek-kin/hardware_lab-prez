"""Записывает автора и название в свойства PDF. Нужен пакет pymupdf; без него шаг пропускается."""
import os, sys
try:
    import pymupdf
except ImportError:
    sys.exit(0)
f = sys.argv[1]
d = pymupdf.open(f)
d.set_metadata({"title": "HARDWARE LAB. Understanding Drivers. Exploring Intel DSA", "author": "Ерешеев Алинур, ПИ-2-26", "subject": "Intel Driver & Support Assistant", "keywords": "драйверы, Intel DSA, Windows, оборудование"})
d.save(f + ".tmp", garbage=3, deflate=True)
d.close()
os.replace(f + ".tmp", f)
