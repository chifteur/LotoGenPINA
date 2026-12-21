# LotoGenPINA

A family lotto drawing board for unbiased draws from 1 to 90, usable on desktop, tablet, and smartphone.

## Language

**Draw Board**:
The 90-number grid displaying every number from 1 to 90 and its current draw state (**Not drawn**, **Drawn**, or **Latest draw**).
_Avoid_: Table, card, sheet

**Latest Number**:
The most recently drawn number in the active game, or empty before the first draw.
_Avoid_: Current number, active ball

**Recent Draws**:
The short ordered history of the most recently drawn numbers in the active game.
_Avoid_: Log, feed

**Number Checker**:
The live lookup tool that reports whether comma-separated candidate numbers are **Drawn** or **Not drawn** without changing the game.
_Avoid_: Validator, scanner

**Tablet / Desktop Layout**:
The full-board presentation used on wider screens, kept unchanged as the baseline experience.
_Avoid_: Legacy view, PC view

**Smartphone Layout**:
The single-screen portrait presentation used on narrow screens, showing only the header, **Latest Number**, **Draw Board**, primary draw action, and the **Options Drawer** trigger without scrolling.
_Avoid_: Mobile app, responsive view

**Options Drawer**:
The collapsible bottom sheet available only in the **Smartphone Layout** that holds secondary controls (**Progress**, **Shake the bag**, **Reset**, **Recent Draws**, **Number Checker**, and the legend).
_Avoid_: Menu, sidebar, modal
