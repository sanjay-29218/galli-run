"""Read only a small window of the public JRC GHSL height raster via HTTP ranges."""
import json, rasterio, numpy as np
from rasterio.windows import from_bounds
from rasterio.windows import Window
url='https://jrc-ghsl.s3.amazonaws.com/ghs-built-h-anbh/r2023a/4326/3asec/2018/GHS_BUILT_H_ANBH_E2018_GLOBE_R2023A_4326_3ss_V1_0.tif'
with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', CPL_VSIL_CURL_ALLOWED_EXTENSIONS=".tif", GDAL_HTTP_TIMEOUT="30"):
 with rasterio.open('/vsicurl/'+url) as src:
    print(src.name,src.crs,src.width,src.height,src.block_shapes,src.nodata,src.scales,src.offsets)
    r,c=src.index(85.302,27.715)
    window=Window(c,r,22,21)
    data=src.read(1,window=window,masked=True)
    print(data)
    bounds=src.window_bounds(window)
    with open('research/height.json','w') as out:
        json.dump(dict(source=url,description="GHS-BUILT-H R2023A ANBH 2018. European Commission JRC. CC BY 4.0. Window in WGS84, metres.",bounds=bounds,rows=data.filled(0).tolist()),out)
