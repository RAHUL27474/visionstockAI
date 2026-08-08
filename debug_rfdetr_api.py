from rfdetr import RFDETRBase
from PIL import Image
import numpy as np

model = RFDETRBase()
print(f'Model type: {type(model).__name__}')
print(f'Class names: {model.class_names[:5]}...')

# Test with a file path string
img_path = "test_img.png"
Image.new('RGB', (100, 100), color=(100, 100, 100)).save(img_path)

print('\n--- Test 1: file path string ---')
preds = model.predict(img_path)
print(f'Predictions: {len(preds)}')
if len(preds) > 0:
    for i in range(len(preds.class_id)):
        cid = preds.class_id[i]
        conf = preds.confidence[i]
        name = model.class_names[cid] if cid < len(model.class_names) else f'id={cid}'
        print(f'  {name}: {conf:.2%}')

print('\n--- Test 2: PIL Image ---')
img = Image.open(img_path)
preds = model.predict(img)
print(f'Predictions: {len(preds)}')
if len(preds) > 0:
    for i in range(len(preds.class_id)):
        cid = preds.class_id[i]
        conf = preds.confidence[i]
        name = model.class_names[cid] if cid < len(model.class_names) else f'id={cid}'
        print(f'  {name}: {conf:.2%}')

print('\n--- Test 3: numpy array ---')
arr = np.array(img)
preds = model.predict(arr)
print(f'Predictions: {len(preds)}')
if len(preds) > 0:
    for i in range(len(preds.class_id)):
        cid = preds.class_id[i]
        conf = preds.confidence[i]
        name = model.class_names[cid] if cid < len(model.class_names) else f'id={cid}'
        print(f'  {name}: {conf:.2%}')

print('\n--- Test 4: with threshold ---')
preds = model.predict(img_path, threshold=0.3)
print(f'Predictions: {len(preds)}')

# Cleanup
import os
os.remove(img_path)
