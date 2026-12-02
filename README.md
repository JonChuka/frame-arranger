# Frame Arranger

A Figma plugin that tidies a messy page: sort selected frames (or any layers), snap them into a clean grid on the canvas, and reorder them in the layers panel.

## Features

- **Sort by** name (natural order, so Frame 2 comes before Frame 10), position (reading order), current layer order, width, height or area. Ascending or descending.
- **Arrange on canvas:** grid with set columns (or auto) and a gap. Starts from the top-left of the selection. Columns and rows size to the largest item.
- **Reorder in layers panel:** the first sorted item ends up at the top of the list.
- Use either one or both. One undo step reverses it. Settings are remembered.

## Install (development)

1. Download this folder.
2. In the Figma desktop app: Plugins, Development, Import plugin from manifest, then choose `manifest.json`.
3. Select two or more layers that share a parent, then run **Frame Arranger**.

To publish privately to a team, create a plugin in Figma to get an ID and replace `REPLACE_WITH_ID_FROM_FIGMA` in the manifest.

## Notes

- Layers must share the same parent (the same page, frame or section).
- If the parent uses auto layout, the canvas grid is skipped, because auto layout controls positions. Reordering still works.
- Everything runs locally. No network access.

## Licence

MIT
