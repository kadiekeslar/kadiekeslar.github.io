export const examples = [
  { id: "arrays", label: "Arrays & shared references", source: "values = [3, 1, 4]\nother = values\nvalues[1] = 9\nlast = other[-1]" },
  { id: "variables", label: "Variables & arithmetic", source: "x = 2\ny = x + 3\nx = y" },
  { id: "bounds", label: "Find an index bug", source: "values = [3, 1, 4]\nvalues[3] = 9" },
  { id: "nested", label: "Lists inside lists", source: "row = [1, 2]\ngrid = [row, row]\ngrid[0][1] = 8" },
];
