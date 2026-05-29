# Antigravity Workspace Rules: Wanjh Wati Core Architecture

1. Strict Code and Rendering Separation: Keep game rules, state logic, and player boundary checks entirely separate from visual rendering scripts to allow a seamless path to multiplayer migration later.
2. Fixed Physics and Variable Rendering: Run physics calculations and tag-detection logic at a reliable, fixed step (60 Hz), while allowing rendering frames to fluctuate dynamically.
3. Spatial Coordinate System: 
   - Origin (0,0,0) is at the intersection of the kapalpati (front line) and the longitudinal axis of the surpati.
   - The Z-axis is longitudinal progression down the court.
   - The X-axis is lateral movement.
   - The Y-axis captures vertical height (midpoint capsule height = 0.9m).