const viewport = document.getElementById("viewport");
let rectCounter = 0;
let textCounter = 0;
const elements = [];
let activeTool = null;
const toolbarBtns = document.querySelectorAll(".toolbar button");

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

  const div = document.createElement("div");
  div.className = "rect";
  div.dataset.id = id;

  div.style.left = x + "px";
  div.style.top = y + "px";
  div.style.width = width + "px";
  div.style.height = height + "px";

  viewport.appendChild(div);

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
      createRectangle(x, y, 120, 80);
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



