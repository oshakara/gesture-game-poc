# Left/right and mirror illustrations

The games ship 48 transparent portraits in `images/people/portraits/`:
`<character>.webp` for front views and `<character>_back.webp` for back
views. The character IDs and pose geometry are defined in `js/people.js`.
A shared pose rig keeps the front and back views and left and right poses
consistent. A simple drawn figure remains available if the portrait fails
to load.

The optional whole-pose PNG paths described in the root README still take
precedence when a matching file exists. The game draws the opposite side by
flipping the same image; don't include lettering in a pose illustration.

Each quiz round ends after 10 answers. Select もういちど to play another round.
