const viewport = document.getElementById("viewport");
const toolbar = document.querySelector(".toolbar");
const toolbarBtns = document.querySelectorAll(".toolbar button");
const xInput = document.querySelector("#x");
const yInput = document.querySelector("#y");
const wInput = document.querySelector("#width");
const hInput = document.querySelector("#height");
const aInput = document.querySelector("#rotate");
const cInput = document.querySelector("#color");
const colorHexa = document.querySelector("#color-hexa");
const oInput = document.querySelector("#opacity");
const rInput = document.querySelector("#radius");
const MAXWIDTH = 180;
const MAXHEIGHT = 120;
const MINWIDTH = 20;
const MINHEIGHT = 20
const elements = [];
let rectCounter = 0;
let textCounter = 0;
let activeTool = null;
let selectedRect = null;
let selectedId = null;


const getData = () => {

  const data = JSON.parse(localStorage.getItem("canvas-data")) || [];
  elements.length = 0;   
  elements.push(...data); 
  renderElements();

}
window.addEventListener("DOMContentLoaded", getData);

  console.log(elements)

// tool selection

toolbarBtns.forEach(btn => {
  btn.addEventListener("click", function() {
    activeTool = this.dataset.type;
    this.classList.add("active");
  })
})

const createResizers = (rect) => {
  ["top-left", "top-right", "bottom-left", "bottom-right"].forEach(pos => {
    const handle = document.createElement("div");
    handle.className = `resizer ${pos}`;
    rect.appendChild(handle);

    handle.addEventListener("mousedown", (e) => {
      if (e.altKey) {
        startRotate(e, rect);
      } else {
        startResize(e, rect, pos);
      }
    });
  });
}

const rectSelection =(rect) => {
  rect.addEventListener("mousedown", (e) => {
    console.log(e)
    if (e.target.classList.contains("resizer")) return;
    
    selectRect(e, rect);
    startDrag(e, rect);
  });
}
// create rectangle element

const createRectangle = (x, y, width, height) => {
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
  elements.push({
    id,
    type: "rect",
    x,
    y,
    width,
    height,
    styles:{

    }
  })

  document.querySelector(".toolbar button").classList.remove("active")
  console.log(elements);
  setData(elements);
}

// select rectangle

function selectRect(e, rect) {
  e.stopPropagation();
  document
    .querySelectorAll(".rect.selected")
    .forEach(el => el.classList.remove("selected"));

  rect.classList.add("selected");
  selectedRect = rect;
  selectedId =  rect.dataset.id;
  
  updateInputsFromSelected()
}

// deselect rectangle when clicking on viewport

const deselectRect = () => {  
 document
    .querySelectorAll(".rect.selected")
    .forEach(el => el.classList.remove("selected"));
  selectedRect = null;
  selectedId = null;
  clearInputs();
  return;
}

viewport.addEventListener("mousedown", () => {
 deselectRect();
});
toolbar.addEventListener("mousedown", () => {
 deselectRect();
});

// resize rectangle

function startResize(e, rect, corner) {
  e.stopPropagation();

  const viewportRect = viewport.getBoundingClientRect();

  const startMouseX = e.clientX;
  const startMouseY = e.clientY;

  const startLeft = rect.offsetLeft;
  const startTop = rect.offsetTop;
  const startWidth = rect.offsetWidth;
  const startHeight = rect.offsetHeight;

  // finding right and bottom corners

  const anchor = {
    x: corner.includes("right") ? startLeft : startLeft + startWidth,
    y: corner.includes("bottom") ? startTop : startTop + startHeight
  };

  function onMouseMove(ev) {
    let mouseX = ev.clientX - viewportRect.left;
    let mouseY = ev.clientY - viewportRect.top;

    // Clamp mouse inside viewport
    mouseX = Math.max(0, Math.min(mouseX, viewportRect.width));
    mouseY = Math.max(0, Math.min(mouseY, viewportRect.height));

    let newLeft = Math.min(mouseX, anchor.x);
    let newTop = Math.min(mouseY, anchor.y);
    let newRight = Math.max(mouseX, anchor.x);
    let newBottom = Math.max(mouseY, anchor.y);

    let newWidth = Math.max(MINWIDTH, newRight - newLeft);
    let newHeight = Math.max(MINHEIGHT, newBottom - newTop);

    // Final clamp to viewport
    if (newLeft + newWidth > viewportRect.width) {
      newWidth = viewportRect.width - newLeft;
    }
    if (newTop + newHeight > viewportRect.height) {
      newHeight = viewportRect.height - newTop;
    }
    
      
    xInput.value = newLeft;
    yInput.value = newTop;
    wInput.value = newWidth;
    hInput.value = newHeight;

    rect.style.left = newLeft + "px";
    rect.style.top = newTop + "px";
    rect.style.width = newWidth + "px";
    rect.style.height = newHeight + "px";

    syncRectState(rect);
  }

  function onMouseUp() {
    document.removeEventListener("mousemove", onMouseMove);
    document.removeEventListener("mouseup", onMouseUp);
  }

  document.addEventListener("mousemove", onMouseMove);
  document.addEventListener("mouseup", onMouseUp);
}

// drag rectangle

function startDrag(e, rect) {
  e.stopPropagation();

  const viewportRect = viewport.getBoundingClientRect();

  const startMouseX = e.clientX;
  const startMouseY = e.clientY;

  const startLeft = rect.offsetLeft;
  const startTop = rect.offsetTop;

  function onMouseMove(ev) {
    let dx = ev.clientX - startMouseX;
    let dy = ev.clientY - startMouseY;

    let newLeft = startLeft + dx;
    let newTop = startTop + dy;

    // Clamp inside viewport
    newLeft = Math.max(
      0,
      Math.min(newLeft, viewportRect.width - rect.offsetWidth)
    );
    newTop = Math.max(
      0,
      Math.min(newTop, viewportRect.height - rect.offsetHeight)
    );

    rect.style.left = newLeft + "px";
    rect.style.top = newTop + "px";

    
    xInput.value = newLeft;
    yInput.value = newTop;

    syncRectState(rect);
  }

  function onMouseUp() {
    document.removeEventListener("mousemove", onMouseMove);
    document.removeEventListener("mouseup", onMouseUp);
  }

  document.addEventListener("mousemove", onMouseMove);
  document.addEventListener("mouseup", onMouseUp);
}

// rotate rectangle

function startRotate(e, rect) {
  e.stopPropagation();

  const rectBox = rect.getBoundingClientRect();

  const centerX = rectBox.left + rectBox.width / 2;
  const centerY = rectBox.top + rectBox.height / 2;

  function onMouseMove(ev) {
    const dx = ev.clientX - centerX;
    const dy = ev.clientY - centerY;

    let angle = Math.atan2(dy, dx) * (180 / Math.PI);

    rect.style.transform = `rotate(${angle}deg)`;

    aInput.value = angle;
    syncRotationState(rect, angle);
  }

  function onMouseUp() {
    document.removeEventListener("mousemove", onMouseMove);
    document.removeEventListener("mouseup", onMouseUp);
  }

  document.addEventListener("mousemove", onMouseMove);
  document.addEventListener("mouseup", onMouseUp);
}

function syncRotationState(rect, angle) {
  const elem = elements.find(el => el.id === rect.dataset.id);
  if (!elem) return;
  elem.styles.angle = angle;

  console.log(elements)
  setData(elements);
}

// get selected element
console.log(elements)
const getSelectedElement = () => elements.find(el => el.id === selectedId);

console.log(getSelectedElement())
// updated element from input

const updateRectFromInput = (e,key) => {
  const el = getSelectedElement();
  if (!el) return;

  let value = Number(e.target.value);
  if (isNaN(value)) return;

  if (key === "width" || key === "height") {
    value = Math.max(MINWIDTH, value);
  }

  el[key] = value;

  clampToViewport(el);
  updateRectDOM(el);  
  console.log(elements);
  setData(elements);
}

const updateRectStyleFromInput = (e,key) => {
  const el = getSelectedElement();
  if (!el) return;

  if (key === "background") {
    el.styles[key] = e.target.value;
    updateRectDOM(el);
    return;
  }
  
  let value = Number(e.target.value);
  if (isNaN(value)) return;

  if (key === "opacity") {
    value = Math.min(100, Math.max(0, value)) / 100;
  }

  if (key === "radius") {
    value = Math.max(0, value);
  }

  el.styles[key] = value;
  updateRectDOM(el);  
  console.log(elements);
  setData(elements);
}
// applying style on selected rectangle

xInput.addEventListener("change", (e) => updateRectFromInput(e,"x"));
yInput.addEventListener("change", (e) => updateRectFromInput(e,"y"));
wInput.addEventListener("change", (e) => updateRectFromInput(e,"width"));
hInput.addEventListener("change", (e) => updateRectFromInput(e,"height"));
aInput.addEventListener("change", (e) => updateRectStyleFromInput(e,"angle"));
cInput.addEventListener("input", (e) => updateRectStyleFromInput(e,"background"));
oInput.addEventListener("input", (e) => updateRectStyleFromInput(e,"opacity"));
rInput.addEventListener("input", (e) => updateRectStyleFromInput(e,"radius"));

// update DOM

function updateRectDOM(el) {
  const rect = document.querySelector(`[data-id="${el.id}"]`);
  if (!rect) return;

  rect.style.left = el.x || 0 + "px";
  rect.style.top = el.y || 0 + "px";
  rect.style.width = el.width || 0 + "px";
  rect.style.height = el.height || 0 + "px";
  rect.style.transform = `rotate(${el.styles.angle || 0}deg)`;  
  rect.style.backgroundColor = el.styles.background || "#aaaaaa";  
  rect.style.opacity = el.styles.opacity;  
  rect.style.borderRadius = el.styles.radius + "px";
}

// keep the rectangle inside the videwport

function clampToViewport(el) {
  const maxX = viewport.clientWidth - el.width;
  const maxY = viewport.clientHeight - el.height;

  el.x = Math.max(0, Math.min(el.x, maxX));
  el.y = Math.max(0, Math.min(el.y, maxY));
}

// update input values based on selected rectangle

function updateInputsFromSelected() {
  const el = getSelectedElement();

  if (!el) {
    clearInputs();
    return;
  }

  xInput.value = el.x;
  yInput.value = el.y;
  wInput.value = el.width;
  hInput.value = el.height;

  cInput.value = el.styles.background || "#aaaaaa";
  rInput.value = el.styles.radius;
  oInput.value = el.styles.opacity * 100;
  aInput.value = el.styles.angle;
}

const clearInputs = () => {
  document.querySelectorAll(".property-input input").forEach(input => {
    input.value = "";    
    cInput.value = "#aaaaaa"
  });
}

// update the rectangle properties on state object

function syncRectState(rect) {
  const id = rect.dataset.id;
  const selectedEl = elements.find(el => el.id === id);
  if (!selectedEl) return;

  selectedEl.x = rect.offsetLeft;
  selectedEl.y = rect.offsetTop;
  selectedEl.width = rect.offsetWidth;
  selectedEl.height = rect.offsetHeight;

  console.log(elements)
  setData(elements);
}

// create text element

const createText = (x, y) => {
  textCounter++;

  const id = `text_${textCounter}`;

  const div = document.createElement("div");
  div.className = "text";
  div.dataset.id = id;
  div.contentEditable = true;
  div.style.left = x + "px";
  div.style.top = y + "px";
  div.style.minWidth = "10px";
  div.innerText = ""; 

  viewport.appendChild(div);

  elements.push({
    id,
    type: "text",
    x,
    y,
    text:"",
    fontSize:"11px",
  })

  div.focus();

  document.querySelector(".toolbar button").classList.remove("active")
  console.log(elements);
  bindTextEvents(div, id);
  
  setData(elements);
}

// binding updated text to state object

function bindTextEvents(el, id) {

  const index = elements.findIndex(item => item.id === id);

  // update text on field text state object

  el.addEventListener("input", () => {
    elements[index].text = el.innerText;
  });

  // remove empty text nodes

  el.addEventListener("blur", () => {
    if (el.innerText.trim() === "") {
      el.remove();
      if (index !== -1) {
        elements.splice(index, 1);
      }
    }
  });

}

// creating elements based on tool selection

viewport.addEventListener("click", (e) => {
  const rect = viewport.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;

  switch (activeTool) {
    case "text":
      createText(x, y);
      break;

    case "rect":
      createRectangle(x, y, MAXWIDTH, MAXHEIGHT);
      break;

    default:
      return;
  }

  activeTool = null;
  LayerList();
});

// adding each element to layer list

const LayerList = () => {
  const layerList = document.querySelector(".layer-list");
  var layer = '';
  console.log(elements)
  if(elements.length > 0) {
    elements.forEach(element => {
      layer += `<li>${element["type"]}</li>`;
    });
    layerList.innerHTML = layer;
  }
}

const setData = (elements) => {
  localStorage.setItem("canvas-data", JSON.stringify(elements));
}

const renderElements = () => {
  viewport.innerHTML = "";

  elements.forEach(el => {
    if (el.type === "rect") {
      const rect = document.createElement("div");
      rect.className = "rect";
      rect.dataset.id = el.id;


      rect.style.left = el.x + "px";
      rect.style.top = el.y + "px";
      rect.style.width = el.width + "px";
      rect.style.height = el.height + "px";

      rect.style.background = el.styles.bg;
      rect.style.borderRadius = el.styles.radius + "px";
      rect.style.opacity = el.styles.opacity;
      rect.style.transform = `rotate(${el.styles.angle}deg)`;
      
      createResizers(rect);
      rectSelection(rect);

      viewport.appendChild(rect);
    }
  });
}




const clearCanvas = () => {
  elements = [];
  localStorage.removeItem("canvas-data");
  viewport.innerHTML = "";
}