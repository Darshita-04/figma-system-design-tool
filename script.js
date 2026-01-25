//  state
const viewport = document.getElementById("viewport");
const toolbar = document.querySelector(".toolbar");
const toolbarBtns = document.querySelectorAll(".toolbar button");
const layerList = document.querySelector(".layer-list");
const rectProperties = document.querySelector("#rect-properties");
const textProperties = document.querySelector("#text-properties");
const propertyBlocks = document.querySelectorAll(".element-properties");
const panelTitle = document.querySelector(".panel-title");
const exportPanel = document.querySelector("#export-panel");
const exportJSON = document.querySelector("#exportJSON");
const exportHTML = document.querySelector("#exportHTML");

const xInput = document.querySelector("#x");
const yInput = document.querySelector("#y");
const wInput = document.querySelector("#width");
const hInput = document.querySelector("#height");
const aInput = document.querySelector("#rotate");
const bInput = document.querySelector("#bg");
const oInput = document.querySelector("#opacity");
const rInput = document.querySelector("#radius");
const fsInput = document.querySelector("#fsize");
const fwInput = document.querySelector("#fweight");
const lnInput = document.querySelector("#lheight");
const cInput = document.querySelector("#color");
const tInput = document.querySelector("#textContent");

const MAXWIDTH = 180;
const MAXHEIGHT = 120;
const MINWIDTH = 20;
const MINHEIGHT = 20;
const MOVE_STEP = 5;

const elements = [];
let rectCounter = 0;
let textCounter = 0;
let activeTool = null;
let selectedId = null;

// local storage
const setData = () => {
  localStorage.setItem("canvas-data", JSON.stringify(elements));
};

const loadData = () => {
  const data = JSON.parse(localStorage.getItem("canvas-data")) || [];
  elements.length = 0;
  elements.push(...data);

  // update counters to avoid duplicate Id

  rectCounter = Math.max(0, ...elements
    .filter(el => el.type === "rect")
    .map(el => Number(el.id.split("_")[1]))
  );

  console.log(rectCounter)
  textCounter = Math.max(0, ...elements
    .filter(el => el.type === "text")
    .map(el => Number(el.id.split("_")[1]))
  ); 

  renderElements();
  renderLayers();
  updateExportPanel();
};

// DOM update

// clear all input
const clearInputs = () => {
  document.querySelectorAll(".property-input input").forEach(input => input.value = "");
  bInput.value = "#aaaaaa";
};

// update properties input based on selected element
const updateInputsFromSelected = () => {
  const el = getSelectedElement();

  console.log(el)
  if (!el) return clearInputs();

  xInput.value = el.x;
  yInput.value = el.y;
  wInput.value = el.width;
  hInput.value = el.height;
  aInput.value = el.styles.angle || 0;

  if(el.type === "rect") {
    bInput.value = el.styles.background || "#aaaaaa";
    rInput.value = el.styles.radius || 0;
    oInput.value = (el.styles.opacity || 1) * 100;
  } else if (el.type === "text") {
    cInput.value = el.styles.color || "#000000";
    fsInput.value = el.styles.fontSize || 16;
    fwInput.value = el.styles.fontWeight || 400;
    lnInput.value = el.styles.lineHeight || 22;
    tInput.value = el.text;
  } 
};

// update DOM element style
const updateRectDOM = (el) => {
  console.log(el)
  const elemDOM = document.querySelector(`#viewport [data-id="${el.id}"]`);
  if (!elemDOM) return;

  elemDOM.style.left = (el.x || 0) + "px";
  elemDOM.style.top = (el.y || 0) + "px";
  elemDOM.style.width = (el.width || 0) + "px";
  elemDOM.style.height = (el.height || 0) + "px";
  elemDOM.style.transform = `rotate(${el.styles.angle || 0}deg)`;
  elemDOM.style.zIndex = el.zIndex;

  if(el.type === "rect") {
    elemDOM.style.backgroundColor = el.styles.background || "#aaaaaa";
    elemDOM.style.opacity = el.styles.opacity || 1;
    elemDOM.style.borderRadius = (el.styles.radius || 0) + "px";
  } else if(el.type === "text") {
    elemDOM.innerHTML = el.text
    elemDOM.style.color = el.styles.color || "#000000";
    elemDOM.style.fontSize = (el.styles.fontSize || 16) + "px";
    elemDOM.style.fontWeight = el.styles.fontWeight || 400;
    elemDOM.style.lineHeight = (el.styles.lineHeight || 22) + "px";
  }
};

// show/hide export panel
const updateExportPanel = () => {
  if (elements.length > 0) {
    exportPanel.style.display = "block";
  } else {
    exportPanel.style.display = "none";
  }
}

// keep text element selected when related properties are focused
document.querySelectorAll("#text-properties input").forEach(input => {
  input.addEventListener("focus",() => {
    document.querySelector(`.text[data-id="${selectedId}"]`).classList.add("selected");
  })
})

// state update helpers

const getSelectedElement = () => elements.find(el => el.id === selectedId);

const syncRectState = (rect) => {
  const selectedEl = elements.find(el => el.id === rect.dataset.id);
  if (!selectedEl) return;

  selectedEl.x = rect.offsetLeft;
  selectedEl.y = rect.offsetTop;
  selectedEl.width = rect.offsetWidth;
  selectedEl.height = rect.offsetHeight;

  setData();
};

const syncRotationState = (rect, angle) => {
  const selectedEl = elements.find(el => el.id === rect.dataset.id);
  if (!selectedEl) return;

  selectedEl.styles.angle = angle;
  setData();
};

// interactions

// function make sures that element stays inside the viewport
const clampToViewport = (el) => {
  const maxX = viewport.clientWidth - el.width;
  const maxY = viewport.clientHeight - el.height;
  el.x = Math.max(0, Math.min(el.x, maxX));
  el.y = Math.max(0, Math.min(el.y, maxY));
};

// resize
const startResize = (e, rect, corner) => {
  e.stopPropagation();

  const viewportRect = viewport.getBoundingClientRect();
  const startMouseX = e.clientX;
  const startMouseY = e.clientY;

  const startLeft = rect.offsetLeft;
  const startTop = rect.offsetTop;
  const startWidth = rect.offsetWidth;
  const startHeight = rect.offsetHeight;

  const anchor = {
    x: corner.includes("right") ? startLeft : startLeft + startWidth,
    y: corner.includes("bottom") ? startTop : startTop + startHeight
  };

  const onMouseMove = (ev) => {
    let mouseX = ev.clientX - viewportRect.left;
    let mouseY = ev.clientY - viewportRect.top;

    mouseX = Math.max(0, Math.min(mouseX, viewportRect.width));
    mouseY = Math.max(0, Math.min(mouseY, viewportRect.height));

    let newLeft = Math.min(mouseX, anchor.x);
    let newTop = Math.min(mouseY, anchor.y);
    let newRight = Math.max(mouseX, anchor.x);
    let newBottom = Math.max(mouseY, anchor.y);

    let newWidth = Math.max(MINWIDTH, newRight - newLeft);
    let newHeight = Math.max(MINHEIGHT, newBottom - newTop);

    if (newLeft + newWidth > viewportRect.width) newWidth = viewportRect.width - newLeft;
    if (newTop + newHeight > viewportRect.height) newHeight = viewportRect.height - newTop;

    rect.style.left = newLeft + "px";
    rect.style.top = newTop + "px";
    rect.style.width = newWidth + "px";
    rect.style.height = newHeight + "px";

    xInput.value = newLeft;
    yInput.value = newTop;
    wInput.value = newWidth;
    hInput.value = newHeight;

    syncRectState(rect);
  }

  const onMouseUp = () => {
    document.removeEventListener("mousemove", onMouseMove);
    document.removeEventListener("mouseup", onMouseUp);
  }

  document.addEventListener("mousemove", onMouseMove);
  document.addEventListener("mouseup", onMouseUp);
}

// drag
const startDrag = (e, el) => {
  e.stopPropagation();

  const viewportRect = viewport.getBoundingClientRect();
  const startMouseX = e.clientX;
  const startMouseY = e.clientY;
  const startLeft = el.offsetLeft;
  const startTop = el.offsetTop;

  const onMouseMove = (ev) => {
    let dx = ev.clientX - startMouseX;
    let dy = ev.clientY - startMouseY;

    let newLeft = startLeft + dx;
    let newTop = startTop + dy;

    newLeft = Math.max(0, Math.min(newLeft, viewportRect.width - el.offsetWidth));
    newTop = Math.max(0, Math.min(newTop, viewportRect.height - el.offsetHeight));

    el.style.left = newLeft + "px";
    el.style.top = newTop + "px";

    xInput.value = newLeft;
    yInput.value = newTop;

    syncRectState(el);
  }

  const onMouseUp = () => {
    document.removeEventListener("mousemove", onMouseMove);
    document.removeEventListener("mouseup", onMouseUp);
  }

  document.addEventListener("mousemove", onMouseMove);
  document.addEventListener("mouseup", onMouseUp);
}

// keyboard support for element movement

const handleArrowMove = (e) => {
  console.log(selectedId)
  if (!selectedId) return;

  const el = getSelectedElement();
  if (!el) return;

  let dx = 0;
  let dy = 0;

  switch (e.key) {
    case "ArrowUp":
      dy = -MOVE_STEP;
      break;
    case "ArrowDown":
      dy = MOVE_STEP;
      break;
    case "ArrowLeft":
      dx = -MOVE_STEP;
      break;
    case "ArrowRight":
      dx = MOVE_STEP;
      break;
    default:
      return;
  }

  e.preventDefault(); // stop page scroll
  moveElement(el, dx, dy);
}

const moveElement = (el, dx, dy) => {
  const viewportRect = viewport.getBoundingClientRect();

  let newX = el.x + dx;
  let newY = el.y + dy;

  // keeping it inside viewport
  newX = Math.max(0, Math.min(newX, viewportRect.width - el.width));
  newY = Math.max(0, Math.min(newY, viewportRect.height - el.height));

  el.x = newX;
  el.y = newY;

  updateRectDOM(el);
  setData();
}

window.addEventListener("keydown", handleArrowMove);

// rotate
const startRotate = (e, el) => {
  e.stopPropagation();

  const elBox = el.getBoundingClientRect();
  const centerX = elBox.left + elBox.width / 2;
  const centerY = elBox.top + elBox.height / 2;

  const onMouseMove = (ev) => {
    const dx = ev.clientX - centerX;
    const dy = ev.clientY - centerY;

    const angle = Math.atan2(dy, dx) * (180 / Math.PI);
    el.style.transform = `rotate(${angle}deg)`;
    aInput.value = angle;

    syncRotationState(el, angle);
  }

  const onMouseUp = () => {
    document.removeEventListener("mousemove", onMouseMove);
    document.removeEventListener("mouseup", onMouseUp);
  }

  document.addEventListener("mousemove", onMouseMove);
  document.addEventListener("mouseup", onMouseUp);
}

// delete
const deleteSelectedElement = () => {
  if (!selectedId) return;

  // remove from elements array
  const index = elements.findIndex(el => el.id === selectedId);
  if (index === -1) return;

  elements.splice(index, 1);

  // remove DOM node
  const domEl = document.querySelector("#viewport .selected");
  if (domEl) domEl.remove();

  // clear selection
  selectedId = null;
  clearInputs();
  
  syncZIndex();
  // save updated data
  setData();
  renderLayers();
  updateExportPanel();
};

window.addEventListener("keydown", (e) => {
  if (!selectedId) return;
  if (
    document.activeElement.tagName === "input"
  ) return;

  if (e.key === "Delete") {
    deleteSelectedElement();
  }
});

// rect elements

const createResizers = (el) => {
  ["top-left", "top-right", "bottom-left", "bottom-right"].forEach(pos => {
    const handle = document.createElement("div");
    handle.className = `resizer ${pos}`;
    el.appendChild(handle);

    handle.addEventListener("mousedown", (e) => {
      if (e.altKey) startRotate(e, el);
      else startResize(e, el, pos);
    });
  });
};

const rectSelection = (rect) => {
  rect.addEventListener("mousedown", (e) => {
    if (e.target.classList.contains("resizer")) return;
    selectElement(rect);
    startDrag(e, rect);
  });
};

const createRectangle = (x, y, width = MAXWIDTH, height = MAXHEIGHT) => {
  rectCounter++;
  const id = `rect_${rectCounter}`;
  const rect = document.createElement("div");
  rect.className = "rect";
  rect.dataset.id = id;

  rect.style.left = x + "px";
  rect.style.top = y + "px";
  rect.style.width = width + "px";
  rect.style.height = height + "px";

  createResizers(rect);
  rectSelection(rect);

  viewport.appendChild(rect);

  xInput.value = x;
  yInput.value = y;
  wInput.value = width;
  hInput.value = height;

  elements.unshift({
    id,
    type: "rect",
    x,
    y,
    width, 
    height,
    zIndex: 1,
    styles: { background: "#aaaaaa", radius: 0, opacity: 1, angle: 0 }
  });

  activeTool = null;
  document.querySelector(".toolbar button").classList.remove("active");
  syncZIndex();
  setData();
  renderElements();
  renderLayers();
  updateExportPanel();
};

// text elements

const createText = (x, y) => {
  textCounter++;
  const id = `text_${textCounter}`;
  const text = document.createElement("div");

  text.className = "text";
  text.dataset.id = id;
  text.contentEditable = true;
  text.style.left = x + "px";
  text.style.top = y + "px";
  text.style.minWidth = "10px";
  text.innerText = "";

  viewport.appendChild(text);

  elements.unshift({
    id,
    type: "text",
    x,
    y,
    width, 
    height,
    zIndex: 1,
    text: "",
    styles: { fontSize: 16, fontWeight: "400", color: "#000000", lineHeight: 22, angle:0}
  });

  text.focus();
  syncZIndex();
  setData();
  bindTextEvents(text, id);  
  createResizers(text);
  renderLayers();  
  updateExportPanel();
};

const bindTextEvents = (el, id) => {
  const index = elements.findIndex(item => item.id === id);

  el.addEventListener("input", () => {
    elements[index].text = el.innerText;
    tInput.value = el.innerText;
    setData();
    selectElement(el);
    renderLayers();
  });

  el.addEventListener("mousedown", (e) => {
    selectElement(el);
    startDrag(e,el);
    setData();
    if (e.altKey) startRotate(e, el);
    el.classList.add("selected")
  });

  el.addEventListener("blur", () => {
    activeTool = null;
    document.querySelector(`.toolbar button[data-type="text"]`).classList.remove("active")
    el.classList.remove("selected")
    if (el.innerText.trim() === "") {
      el.remove();
      if (index !== -1) elements.splice(index, 1);
      setData();
      renderLayers();
    }
  });
};

// selection 
const selectElement = (el) => {

  selectedId = el.dataset.id;

  document.querySelectorAll("#viewport .selected").forEach(el => el.classList.remove("selected"));  
  document.querySelector(`#viewport [data-id="${selectedId}"]`).classList.add("selected");

  document.querySelectorAll(".layer-item.selected").forEach(el => el.classList.remove("selected"));
  document.querySelector(`.layer-item[data-id="${selectedId}"]`).classList.add("selected");


  console.log(el.tagName,selectedId)
  if(el.tagName === "LI" && selectedId?.toString().includes('text') ) {
    document.querySelector(`#viewport [data-id="${selectedId}"]`).focus()
  } 

  // get selected element from state
  const element = elements.find(e => e.id === selectedId);

  if (!element) return;
  console.log(el)
  
  propertyBlocks.forEach(blocks => blocks.style.display = "block");
  if (element.type === "rect") {
    rectProperties.style.display = "block";
    textProperties.style.display = "none";
    panelTitle.textContent = "Rectangle";
  } else if (element.type === "text") {
    panelTitle.textContent = "Text";
    rectProperties.style.display = "none";
    textProperties.style.display = "block";
  }
  updateInputsFromSelected();
};

const deselectRect = () => {
  document.querySelectorAll(".selected").forEach(el => el.classList.remove("selected"));
  selectedId = null;
  panelTitle.textContent = "Page";
  propertyBlocks.forEach(blocks => blocks.style.display = "none");
  clearInputs();
};

const syncZIndex = () => {
  elements.forEach((el, index) => {
    el.zIndex = elements.length - index; // index 0 = topmost
  });
}


// property panel
const updateRectFromInput = (e, key) => {
  const el = getSelectedElement();

  console.log(el)
  if (!el) return;

  if (key === "text") {
    el[key] = e.target.value;
    setData();
    updateRectDOM(el);
    return;
  }

  let value = Number(e.target.value);
  if (isNaN(value)) return;

  if (key === "width" || key === "height") value = Math.max(MINWIDTH, value);
  el[key] = value;

  clampToViewport(el);
  setData();
  updateRectDOM(el);
};

const updateRectStyleFromInput = (e, key) => {
  const el = getSelectedElement();
  if (!el) return;

  if (key === "background") {
    el.styles.background = e.target.value;
    updateRectDOM(el);
    setData();
    return;
  }

  if (key === "color") {
    el.styles.color = e.target.value;
    updateRectDOM(el);
    setData();
    return;
  }

  let value = Number(e.target.value);
  if (isNaN(value)) return;

  if (key === "opacity") value = Math.min(100, Math.max(0, value)) / 100;
  if (key === "radius") value = Math.max(0, value);

  el.styles[key] = value;
  updateRectDOM(el);
  setData();
};

// events
viewport.addEventListener("click", (e) => {
  const rectBounds = viewport.getBoundingClientRect();
  const x = e.clientX - rectBounds.left;
  const y = e.clientY - rectBounds.top;

  switch (activeTool) {
    case "rect": createRectangle(x, y); break;
    case "text": createText(x, y); break;
    default: return;
  }
});

toolbarBtns.forEach(btn => {
  btn.addEventListener("click", () => {
    activeTool = btn.dataset.type;
    toolbarBtns.forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
  });
});

viewport.addEventListener("mousedown", deselectRect);
toolbar.addEventListener("mousedown", deselectRect);

xInput.addEventListener("change", (e) => updateRectFromInput(e, "x"));
yInput.addEventListener("change", (e) => updateRectFromInput(e, "y"));
wInput.addEventListener("change", (e) => updateRectFromInput(e, "width"));
hInput.addEventListener("change", (e) => updateRectFromInput(e, "height"));
tInput.addEventListener("input", (e) => updateRectFromInput(e, "text"));
aInput.addEventListener("change", (e) => updateRectStyleFromInput(e, "angle"));
bInput.addEventListener("input", (e) => updateRectStyleFromInput(e, "background"));
oInput.addEventListener("input", (e) => updateRectStyleFromInput(e, "opacity"));
rInput.addEventListener("input", (e) => updateRectStyleFromInput(e, "radius"));
cInput.addEventListener("input", (e) => updateRectStyleFromInput(e, "color"));
fsInput.addEventListener("input", (e) => updateRectStyleFromInput(e, "fontSize"));
fwInput.addEventListener("input", (e) => updateRectStyleFromInput(e, "fontWeight"));
lnInput.addEventListener("input", (e) => updateRectStyleFromInput(e, "lineHeight"));

// layer list
const renderLayers = () => {
  layerList.innerHTML = "";

  elements.forEach((el,idx) => {
    const li = document.createElement("li");
    li.className = el.type  === "rect" ? "layer-item rect-layer" : "layer-item text-layer";
    li.dataset.id = el.id;

    const upBtn = document.createElement("button");
    upBtn.textContent = "⬆";
    upBtn.onclick = () => moveLayerUp(idx);

    const downBtn = document.createElement("button");
    downBtn.textContent = "⬇";
    downBtn.onclick = () => moveLayerDown(idx);

    const label = document.createElement("span");
    label.textContent = el.type === "rect"
      ? `Rectangle ${el.id}`
      : el.text?.slice(0, 10) || "Text";

    li.append(label, upBtn, downBtn);

    // li.textContent =
    //   el.type === "rect"
    //     ? `Rectangle`
    //     : el.text?.slice(0, 10) || "Text";

    // click layer → select element on viewport
    li.addEventListener("click", (e) => {
      const node = document.querySelector(`.layer-item[data-id="${el.id}"]`);
      if (node) {
        selectElement(node);
      }
    });

    layerList.appendChild(li);
  });

};

// layer up down

const moveLayerUp = (index) => {
  if (index === 0) return;
  swapElements(index, index - 1);
}
const moveLayerDown = (index) => {
  if (index === elements.length - 1) return;
  swapElements(index, index + 1);
}

const swapElements = (i, j) => {
  [elements[i], elements[j]] = [elements[j], elements[i]];

  syncZIndex();
  setData();
  renderElements();
  renderLayers();
}

// render 
const renderElements = () => {
  viewport.innerHTML = "";
  elements.forEach((el,idx) => {
    if (el.type === "rect") {
      const rect = document.createElement("div");
      rect.className = "rect";
      rect.dataset.id = el.id;

      
      rect.style.zIndex = elements.length - idx;
      rect.style.left = el.x + "px";
      rect.style.top = el.y + "px";
      rect.style.width = el.width + "px";
      rect.style.height = el.height + "px";
      rect.style.background = el.styles.background;
      rect.style.borderRadius = el.styles.radius + "px";
      rect.style.opacity = el.styles.opacity;
      rect.style.transform = `rotate(${el.styles.angle}deg)`;

      createResizers(rect);
      rectSelection(rect);
      viewport.appendChild(rect);
    } else if (el.type === "text") {

      const text = document.createElement("div");
      text.className = "text";
      text.dataset.id = el.id;
      text.contentEditable = true;

      text.style.zIndex = elements.length - idx;
      text.style.left = el.x + "px";
      text.style.top = el.y + "px";
      text.style.width = el.width + "px";
      text.style.height = el.height + "px";
      text.style.fontSize = (el.styles.fontSize || 16) + "px";
      text.style.fontWeight = (el.styles.fontWeight || 400);
      text.style.color = el.styles.color || "#000";
      text.style.lineHeight = (el.styles.lineHeight || 22) + "px";   
      text.style.transform = `rotate(${el.styles.angle}deg)`;   
      text.style.minWidth = "10px";

      text.innerText = el.text || "";
      tInput.value = el.text || "";
      viewport.appendChild(text);
      createResizers(text);
      bindTextEvents(text,el.id);
    }
  });
};

const clearCanvas = () => {
  elements.length = 0;
  localStorage.removeItem("canvas-data");
  viewport.innerHTML = "";
};

// export as JSON

const exportAsJSON = () => {
  const data = {
    elements
  };

  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: "application/json"
  });

  const url = URL.createObjectURL(blob);

  const a = document.createElement("a");
  a.href = url;
  a.download = "figma-design.json";
  a.click();

  URL.revokeObjectURL(url);
}

// export as HTML

const generateHTML = () => {
  let bodyContent = "";

  elements.forEach(el => {
    if (el.type === "rect") {
      bodyContent += `<div style="
          position:absolute;
          left:${el.x}px;
          top:${el.y}px;
          width:${el.width}px;
          height:${el.height}px;
          z-index:${el.zIndex};
          background:${el.styles.background};
          border-radius:${el.styles.radius}px;
          opacity:${el.styles.opacity};
          transform:rotate(${el.styles.angle}deg);"></div>`;
    }
    if (el.type === "text") {
      bodyContent += `<div style="
          position:absolute;
          left:${el.x}px;
          top:${el.y}px;
          z-index:${el.zIndex};
          font-size:${el.styles.fontSize}px;
          font-weight:${el.styles.fontWeight};
          color:${el.styles.color};
          line-height:${el.styles.lineHeight}px;
          transform:rotate(${el.styles.angle}deg);">
          ${el.text}</div>`;
    }
  });

  return `
  <!DOCTYPE html>
  <html>
    <head>
      <meta charset="UTF-8" />
      <title>Exported Design</title>
      <style>
        body {
          margin: 0;
          position: relative;
          width: 100vw;
          height: 100vh;
          background: #f5f5f5;
        }
      </style>
    </head>
    <body>
      ${bodyContent}
    </body>
  </html>
`;
}

const exportAsHTML = () => {
  const html = generateHTML();

  const blob = new Blob([html], { type: "text/html" });
  const url = URL.createObjectURL(blob);

  const a = document.createElement("a");
  a.href = url;
  a.download = "figma-design.html";
  a.click();

  URL.revokeObjectURL(url);
}

exportHTML.addEventListener("click",exportAsHTML);
exportJSON.addEventListener("click",exportAsJSON);

// initialize
window.addEventListener("DOMContentLoaded", () => {
  loadData();
});



