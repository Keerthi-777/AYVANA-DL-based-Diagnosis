import matplotlib.pyplot as plt
from matplotlib.patches import FancyBboxPatch, FancyArrowPatch, RegularPolygon

# --- Setup ---
plt.rcParams['figure.dpi'] = 300
fig, ax = plt.subplots(figsize=(10, 14))
ax.set_xlim(0, 10)
ax.set_ylim(0, 14)
ax.axis('off')

# --- Colors ---
COLORS = {
    "process": "#E3F2FD",
    "decision": "#FFF9C4",
    "calc": "#C8E6C9",
    "high": "#FFCDD2",
    "moderate": "#FFE0B2",
    "low": "#C8E6C9",
    "output": "#F3E5F5",
    "edge": "#2C3E50"
}

# --- Helper Functions ---
def draw_box(x, y, w, h, text, color=COLORS["process"]):
    rect = FancyBboxPatch(
        (x - w/2, y - h/2), w, h,
        boxstyle="round,pad=0.02",
        linewidth=1.5,
        edgecolor=COLORS["edge"],
        facecolor=color
    )
    ax.add_patch(rect)
    ax.text(x, y, text, ha='center', va='center', fontsize=9)

def draw_diamond(x, y, text):
    diamond = RegularPolygon(
        (x, y), numVertices=4, radius=0.6,
        orientation=0.785,
        facecolor=COLORS["decision"],
        edgecolor=COLORS["edge"],
        linewidth=1.5
    )
    ax.add_patch(diamond)
    ax.text(x, y, text, ha='center', va='center', fontsize=8)

def arrow(x1, y1, x2, y2):
    ax.annotate(
        "", xy=(x2, y2), xytext=(x1, y1),
        arrowprops=dict(arrowstyle="->", lw=1.3, color=COLORS["edge"])
    )

# --- Layout Positions ---
Y = {
    "start": 13,
    "collect": 11.8,
    "init": 10.6,
    "process": 9.5,
    "decision1": 8.3,
    "calc": 7.2,
    "decision2": 6.1,
    "classify": 5,
    "results": 3.6,
    "output": 2
}

# --- Main Flow ---
draw_box(5, Y["start"], 5.5, 0.9,
         "Retrieve Questionnaire")

draw_box(5, Y["collect"], 5.5, 0.9,
         "Collect Answers\n{question_id: option_index}")

draw_box(5, Y["init"], 5.5, 0.9,
         "Initialize\n total_score = 0\n max_possible = 0",
         COLORS["calc"])

draw_box(5, Y["process"], 5.5, 0.8,
         "Process Each Question")

draw_diamond(5, Y["decision1"], "More Questions?")

# --- Left Calculation ---
draw_box(2.5, Y["calc"], 4, 1,
         "score = scores[i]\n"
         "total += score\n"
         "max += max(scores)",
         COLORS["calc"])

# --- Right Calculation ---
draw_box(7.5, Y["calc"], 4, 1,
         "percentage = (total / max) × 100",
         COLORS["calc"])

draw_diamond(5, Y["decision2"], "Done?")

draw_box(5, Y["classify"], 5.5, 0.8,
         "Classify Severity")

# --- Results ---
draw_box(2, Y["results"], 2.5, 1,
         "> 60%\nHIGH", COLORS["high"])

draw_box(5, Y["results"], 2.5, 1,
         "> 30%\nMODERATE", COLORS["moderate"])

draw_box(8, Y["results"], 2.5, 1,
         "≤ 30%\nLOW", COLORS["low"])

draw_box(5, Y["output"], 7, 1,
         "Generate Recommendations\nReturn Result",
         COLORS["output"])

# --- Arrows ---
arrow(5, Y["start"]-0.5, 5, Y["collect"]+0.4)
arrow(5, Y["collect"]-0.5, 5, Y["init"]+0.4)
arrow(5, Y["init"]-0.5, 5, Y["process"]+0.3)
arrow(5, Y["process"]-0.4, 5, Y["decision1"]+0.3)

# Branch to calculations
arrow(4.6, Y["decision1"], 2.5, Y["calc"]+0.5)
arrow(5.4, Y["decision1"], 7.5, Y["calc"]+0.5)

# Loop back
arrow(2.5, Y["calc"]-0.5, 5, Y["decision1"]-0.3)

# Continue flow
arrow(7.5, Y["calc"]-0.5, 5, Y["decision2"]+0.3)
arrow(5, Y["decision2"]-0.3, 5, Y["classify"]+0.3)

# Classification split
arrow(4.5, Y["classify"], 2, Y["results"]+0.5)
arrow(5, Y["classify"], 5, Y["results"]+0.5)
arrow(5.5, Y["classify"], 8, Y["results"]+0.5)

# To output
arrow(2, Y["results"]-0.5, 5, Y["output"]+0.5)
arrow(5, Y["results"]-0.5, 5, Y["output"]+0.5)
arrow(8, Y["results"]-0.5, 5, Y["output"]+0.5)

# --- Title ---
plt.title("Severity Assessment Logic", fontsize=16, weight='bold')

plt.tight_layout()
plt.show()