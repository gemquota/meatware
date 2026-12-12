# Meatware 0.0.16 — Platonic Nets

- Removed the turtle macro-organisms, shell habitats, fall-off mechanics, and turtle rendering code from the active simulation.
- Added five dedicated moving Platonic solids: tetrahedron, cube, octahedron, dodecahedron, and icosahedron.
- Each solid is generated from its actual regular-polyhedron vertex and face topology.
- Face adjacency is used to construct a connected planar net. Faces interpolate between the folded 3D solid and the unfolded net.
- After unfolding, each solid refolds with a different face oriented as its new bottom face.
- Solids drift independently and bounce within the world bounds.
- Removed turtle ecology work from the per-frame update path. Existing organism ecology remains.
