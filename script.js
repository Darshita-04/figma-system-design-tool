const viewport = document.getElementById("viewport");
const toolbarBtns = document.querySelectorAll(".toolbar button");
const xInput = document.querySelector("#x");
const yInput = document.querySelector("#y");
const wInput = document.querySelector("#w");
const hInput = document.querySelector("#h");
const rotate = document.querySelector("#rotate");
const MAXWIDTH = 180;
const MAXHEIGHT = 120
const elements = [];
let rectCounter = 0;
let textCounter = 0;
let activeTool = null;
let selectedRect = null;

// tool selection

toolbarBtns.forEach(btn => {
  btn.addEventListener("click", function() {
    activeTool = this.dataset.type;
    this.classList.add("active");
  })
})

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

  rect.addEventListener("mousedown", (e) => {
    selectRect(e, rect);
    if (e.target.classList.contains("resizer")) return;
    startDrag(e, rect);
  });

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
}

// select rectangle

function selectRect(e, rect) {
  e.stopPropagation();

  document
    .querySelectorAll(".rect.selected")
    .forEach(el => el.classList.remove("selected"));

  rect.classList.add("selected");
  selectedRect = rect;

  setStyle(rect)
}

// resize rectangle

function startResize(e, rect, corner) {
  e.stopPropagation();

  const viewportRect = viewport.getBoundingClientRect();

  console.log(viewportRect);

  const startMouseX = e.clientX;
  const startMouseY = e.clientY;

  
  console.log(startMouseX + " " + startMouseY);

  const startLeft = rect.offsetLeft;
  const startTop = rect.offsetTop;
  const startWidth = rect.offsetWidth;
  const startHeight = rect.offsetHeight;

  // finding right and bottom corners

  const anchor = {
    x: corner.includes("right") ? startLeft : startLeft + startWidth,
    y: corner.includes("bottom") ? startTop : startTop + startHeight
  };

  
  console.log(startLeft + " " + startTop + " " + startWidth + " " + startHeight + " " + anchor.x + " " + anchor.y);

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

    let newWidth = Math.max(20, newRight - newLeft);
    let newHeight = Math.max(20, newBottom - newTop);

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

    rotate.value = angle;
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
  elem.styles["rotate"] = `${angle}deg`;
}

// deselect rectangle when clicking on viewport

viewport.addEventListener("mousedown", () => {
  document
    .querySelectorAll(".rect.selected")
    .forEach(el => el.classList.remove("selected"));
  selectedRect = null;
});

// update the rectangle properties on state object

function syncRectState(rect) {
  const id = rect.dataset.id;
  const model = elements.find(el => el.id === id);
  if (!model) return;

  model.x = rect.offsetLeft;
  model.y = rect.offsetTop;
  model.width = rect.offsetWidth;
  model.height = rect.offsetHeight;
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
}

// binding updated text to element object

function bindTextEvents(el, id) {

  const index = elements.findIndex(item => item.id === id);

  // update text on field text element object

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
  if(elements.length > 0) {
    elements.forEach(element => {
      layer += `<li>${element["type"]}</li>`;
    });
    layerList.innerHTML = layer;
  }
}


// Applying style on selected rectangle
const setStyle = (rect) => {
  const color = document.querySelector("#color");
  const colorHexa = document.querySelector("#color-hexa");
  const opacity = document.querySelector("#opacity");

  
  color.addEventListener('change',(e) => {
    if(!selectedRect) return;

    selectedRect.style.backgroundColor = e.target.value;
    colorHexa.textContent = e.target.value;

    rect.style["background-color"] = e.target.value;

    syncColorState(rect,e.target.value)
  })

  opacity.addEventListener('change',(e) => {
    if(!selectedRect) return;

    selectedRect.style.opacity = e.target.value / 100;
    
    rect.style.opacity = e.target.value / 100;
  })
  
}

const syncColorState = (rect,color="gray") => {
  const elem = elements.find(el => el.id === rect.dataset.id);
  if (!elem) return;
  elem.styles["color"] = color;
}


