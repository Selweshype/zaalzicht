# Crops the six bar panels: removes monitor/browser chrome, inpaints TikTok captions + watermark.
import cv2, numpy as np, sys
B = 'gauntlet/bar/'
# crop box (x0,y0,x1,y1) and text boxes to clean, in source coordinates
P = {
 1: dict(crop=(22, 0, 576, 985),  text=[(165, 682, 405, 742), (422, 710, 570, 790)]),
 2: dict(crop=(42, 236, 576, 985), text=[(165, 688, 412, 740), (428, 712, 570, 790)]),
 3: dict(crop=(0, 0, 576, 1004),  text=[(118, 668, 398, 752), (424, 712, 570, 790)]),
 4: dict(crop=(44, 296, 528, 1024), text=[(152, 672, 412, 752), (424, 712, 570, 790)]),
 5: dict(crop=(0, 244, 576, 872),  text=[(148, 672, 412, 778), (424, 712, 570, 790)]),
 6: dict(crop=(0, 188, 576, 928),  text=[(168, 692, 408, 748), (424, 712, 570, 790)]),
}
for i, cfg in P.items():
    im = cv2.imread(f'{B}panel{i}-src.png')
    hsv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV)
    mask = np.zeros(im.shape[:2], np.uint8)
    for (x0, y0, x1, y1) in cfg['text']:
        roi = im[y0:y1, x0:x1].astype(int)
        h = hsv[y0:y1, x0:x1]
        bright = (roi.min(axis=2) > 150)                     # white caption text
        logo = (h[..., 1] > 90) & (h[..., 2] > 150) & (((h[..., 0] > 80) & (h[..., 0] < 100)) | (h[..., 0] > 165) | (h[..., 0] < 5))
        m = (bright | logo).astype(np.uint8) * 255
        m = cv2.dilate(m, np.ones((5, 5), np.uint8), iterations=2)
        mask[y0:y1, x0:x1] = np.maximum(mask[y0:y1, x0:x1], m)
    out = cv2.inpaint(im, mask, 6, cv2.INPAINT_TELEA)
    x0, y0, x1, y1 = cfg['crop']
    out = out[y0:y1, x0:x1]
    cv2.imwrite(f'{B}bar-{i}.png', out)
    print(i, out.shape[1], 'x', out.shape[0])
