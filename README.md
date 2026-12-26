# GTALahore
LAHORE  /  STREET SHIFT
Offline 3D city game   •   Johar Town start

Unzip the folder, keep its files together, then double-click index.html.
Use a recent Chrome, Edge or Safari with WebGL 2 and hardware acceleration.
The browser unpacks a local map at launch. No network, server, account or API key is required.

Start shift begins a 15-stop courier run. Press E near the blue car and drive
straight toward the green marker at UCP. Slow down below 30 km/h at stops.
Walk or drive anywhere in Free roam. M opens the city map. Choose a place
or click near a street, then use Set GPS route or Fast travel. Resume shift
returns to your pending delivery. Progress lasts until you close or reload.

W/S or up/down     Walk, accelerate, brake and reverse
A/D or left/right  Turn
E                  Enter or leave the car
Shift              Run
Space              Handbrake
R                  Recover the car on a nearby road and get in
Mouse drag         Look around
M                  Map / destinations
C                  Change camera
T                  Change time of day
H                  Horn
Esc                Pause / settings / resume

Choose Eco in Controls for lower-powered devices. Modern laptops are the
primary target. A keyboard is recommended. Touch controls are also included.

This is a stylized game world. Street geometry, building footprints, parks
and bridge locations use real data. Missing or merged outlines, building
heights, materials, roadside props, ramps and traffic may differ from reality.
The map ends at the boundary of the Lahore area. Interior spaces are not
modelled. GPS allows two-way travel in-game and is not for real navigation.
Traffic and pedestrians are visual and do not block you.

index.html   Interface and styles
game.js      Game, WebGL renderer, navigation, controls and simulation
data.js      Embedded compressed map and attribution notices
three.js     Three.js r160, MIT

Open Data & credits to export the local map files from the game. The same
files can be decoded from packedCity and packedBlocks in data.js using
base64 then gzip decompression. See LICENSES.txt for format and licenses.

STREET EDITION   /   02
Click Shops while playing. Search by a business name such as Jalal Sons,
Broadway Pizza, Gourmet Restaurant or Layers Bakeshop. Select a result to
centre the map. Try Fast travel to see the storefront up close or Set GPS
route to drive there. Use W, S, A or D to leave the close-up. Stop by a
modelled shop and press its View button to look at the sign.
For landmarks, clear the Browse shops checkbox or open the map again.

The map lists 15,435 named businesses and services after filtering the
December 2026 Overture Maps and OpenStreetMap extracts. Of those, 12,052
have illustrated fronts placed by a nearby road or building edge. The
other 3,383 are searchable pins. Shop fronts load when you approach.
The shop directory filters out records such as unnamed businesses,
some duplicate or low-confidence points and known closures. It may still
contain incorrect locations, closed businesses, omissions and duplicates.
Only selected brands have designs based on photos. The remaining shop
designs are category-based. A shop pin records the source coordinate.
GPS uses a nearby connected road, which can be farther away in areas with
limited road coverage. Use the game for entertainment, not directions.

district.js   Shop data, surfaces, skies and attribution
avenues.js    Roadside details, vehicle updates and moving pedestrians
market.js     Search, shop map and 3D storefronts
See LICENSES.txt for the map format and data and texture credits.
