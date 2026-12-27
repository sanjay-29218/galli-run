"""Sample radial horizons, in tenths of a milliradian, from the GLO-30 surface."""
import json
import numpy as np
import rasterio
with rasterio.open("research/valley.tif") as src:
    img = src.read(1)
    a = np.arange(1440)[:,None]*np.pi/720
    profiles=[]
    for begin,end in [(2200,8100),(8100,15600),(15600,28900)]:
        r=np.arange(begin,end,29)[None,:]
        row,col=rasterio.transform.rowcol(src.transform, (85.309+np.sin(a)*r/98627.5).ravel(),(27.706+np.cos(a)*r/110814.7).ravel())
        heights=img[row,col].reshape((len(a),-1))
        profile=((heights-1315)/r).max(axis=1)
        profiles.append(np.round(profile*10000).astype(int).tolist())
    json.dump(profiles,open('research/skyline.json','w'),separators=(',',':'))
