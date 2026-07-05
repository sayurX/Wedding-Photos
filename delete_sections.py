with open("client/src/App.jsx", "r") as f:
    lines = f.readlines()

# 1. Remove Exhibition and Let's Tell Your Story sections (lines 333-620)
# Note: Python uses 0-based indexing for arrays.
del lines[332:620]

with open("client/src/App.jsx", "w") as f:
    f.writelines(lines)
