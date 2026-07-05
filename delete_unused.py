with open("client/src/App.jsx", "r") as f:
    lines = f.readlines()

# Remove unused states and functions (lines 20-175)
del lines[19:175]

with open("client/src/App.jsx", "w") as f:
    f.writelines(lines)
