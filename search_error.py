import subprocess, sys

# Search for the error message in installed packages
result = subprocess.run(
    [sys.executable, '-c', '''
import rfdetr
import os
rfdetr_path = os.path.dirname(rfdetr.__file__)
# Search for "does not support" in the rfdetr package
import subprocess
result = subprocess.run(["grep", "-r", "does not support image", rfdetr_path], capture_output=True, text=True)
print("rfdetr package results:")
print(result.stdout)
print(result.stderr)
'''],
    capture_output=True, text=True
)
print(result.stdout)
print(result.stderr)

# Also search in the inference package
result = subprocess.run(
    [sys.executable, '-c', '''
import inference
import os
inf_path = os.path.dirname(inference.__file__)
import subprocess
result = subprocess.run(["grep", "-r", "does not support image", inf_path], capture_output=True, text=True)
print("inference package results:")
print(result.stdout[:2000])
print(result.stderr)
'''],
    capture_output=True, text=True
)
print(result.stdout)
print(result.stderr)
