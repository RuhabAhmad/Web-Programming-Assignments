// Vanilla JavaScript Image Editor with Undo/Redo and History Panel
// Roll Number: ODD (Step = 3 for Brightness and Saturation)

document.addEventListener('DOMContentLoaded', function () {
  // DOM Elements
  const preview_img = document.querySelector("#preview_img img");
  const container = document.getElementById('container');
  const fileInput = document.getElementById('file_input');
  const chooseImgBtn = document.getElementById('choose_img_btn');
  const mainSlider = document.getElementById('main_slider');
  const filterButtons = document.querySelectorAll('.filter button');
  const filterNameDisplay = document.querySelector('.filter-info .name');
  const filterValueDisplay = document.querySelector('.filter-info .value');
  const rotateButtons = document.querySelectorAll('.rotate button');
  const sepiaSlider = document.getElementById('sepia_slider');
  const sepiaValue = document.querySelector('.sepia-info .value');
  const blurSlider = document.getElementById('blur_slider');
  const blurValue = document.querySelector('.blur-info .value');
  const rotateAngleSlider = document.getElementById('rotate_angle_slider');
  const rotateValue = document.querySelector('.rotate-info .value');
  const flipSlider = document.getElementById('flip_slider');
  const flipValue = document.querySelector('.flip-info .value');
  const resetBtn = document.getElementById('reset_btn');
  const saveBtn = document.getElementById('save_btn');
  const undoBtn = document.getElementById('undo_btn');
  const redoBtn = document.getElementById('redo_btn');
  const historyList = document.getElementById('history_list');

  // Filter state variables
  let brightness = 100;
  let saturation = 100;
  let contrast = 100;
  let grayscale = 0;
  let invert = 0;
  let sepia = 0;
  let blur = 0.0;
  let horizontalFlip = 1.0;
  let verticalFlip = 1.0;
  let rotate = 0;

  // History management
  let history = [];
  let currentHistoryIndex = -1;
  let isApplyingHistory = false;
  let sliderTimeout = null;
  let sepiaTimeout = null;
  let blurTimeout = null;
  let rotateTimeout = null;
  let flipTimeout = null;

  // Initialize history with default state
  function initializeHistory() {
    history = [{
      brightness: 100,
      saturation: 100,
      contrast: 100,
      grayscale: 0,
      invert: 0,
      sepia: 0,
      blur: 0,
      horizontalFlip: 1,
      verticalFlip: 1,
      rotate: 0,
      type: "Initial State",
      value: ""
    }];
    currentHistoryIndex = 0;
    updateHistoryPanel();
    updateUndoRedoButtons();
  }

  // Save current state to history
  function saveState(filterType, filterValue) {
    if (isApplyingHistory) return;

    // Delete future states if we're not at the end of history
    if (currentHistoryIndex < history.length - 1) {
      history = history.slice(0, currentHistoryIndex + 1);
    }

    // Add new state
    const newState = {
      brightness: brightness,
      saturation: saturation,
      contrast: contrast,
      grayscale: grayscale,
      invert: invert,
      sepia: sepia,
      blur: blur,
      horizontalFlip: horizontalFlip,
      verticalFlip: verticalFlip,
      rotate: rotate,
      type: filterType,
      value: filterValue
    };

    history.push(newState);
    currentHistoryIndex = history.length - 1;
    updateHistoryPanel();
    updateUndoRedoButtons();
  }

  // Apply a state from history
  function applyState(state) {
    isApplyingHistory = true;

    brightness = state.brightness;
    saturation = state.saturation;
    contrast = state.contrast;
    grayscale = state.grayscale;
    invert = state.invert;
    sepia = state.sepia;
    blur = state.blur;
    horizontalFlip = state.horizontalFlip;
    verticalFlip = state.verticalFlip;
    rotate = state.rotate;

    // Update image filters
    updateImageFilters();
    updateImageTransform();

    // Update UI controls
    updateUIControls();

    isApplyingHistory = false;
  }

  // Update image filters
  function updateImageFilters() {
    preview_img.style.filter = `brightness(${brightness}%) saturate(${saturation}%) contrast(${contrast}%) invert(${invert}%) grayscale(${grayscale}%) blur(${blur}px) sepia(${sepia}%)`;
  }

  // Update image transform
  function updateImageTransform() {
    preview_img.style.transform = `rotate(${rotate}deg) scale(${horizontalFlip}, ${verticalFlip})`;
  }

  // Update all UI controls to match current state
  function updateUIControls() {
    const activeButton = document.querySelector('.filter button.active');
    if (!activeButton) return;

    const activeFilter = activeButton.textContent.toLowerCase();

    if (activeFilter === "brightness") {
      mainSlider.value = brightness;
      filterValueDisplay.textContent = `${brightness}%`;
    } else if (activeFilter === "saturation") {
      mainSlider.value = saturation;
      filterValueDisplay.textContent = `${saturation}%`;
    } else if (activeFilter === "contrast") {
      mainSlider.value = contrast;
      filterValueDisplay.textContent = `${contrast}%`;
    } else if (activeFilter === "inversion") {
      mainSlider.value = invert;
      filterValueDisplay.textContent = `${invert}%`;
    } else if (activeFilter === "grayscale") {
      mainSlider.value = grayscale;
      filterValueDisplay.textContent = `${grayscale}%`;
    }

    sepiaSlider.value = sepia;
    sepiaValue.textContent = `${sepia}%`;

    blurSlider.value = blur;
    blurValue.textContent = `${Math.round(blur * 10)}%`;

    rotateAngleSlider.value = rotate;
    rotateValue.textContent = `${rotate}deg`;

    const flipScaleValue = horizontalFlip;
    flipSlider.value = flipScaleValue;
    flipValue.textContent = `${Math.round(flipScaleValue * 100)}%`;
  }

  // Update history panel UI
  function updateHistoryPanel() {
    historyList.innerHTML = '';

    history.forEach((state, index) => {
      const isActive = index === currentHistoryIndex;
      const itemClass = index === 0 ? "history-item initial" : "history-item";
      const activeClass = isActive ? " active" : "";

      let displayValue = state.value;

      const historyHTML = `
        <div class="${itemClass}${activeClass}" data-index="${index}">
          <span class="history-name">${state.type}</span>
          ${displayValue ? `<span class="history-value">${displayValue}</span>` : ""}
        </div>
      `;
      historyList.insertAdjacentHTML('beforeend', historyHTML);
    });

    // Add click handlers to history items
    const historyItems = document.querySelectorAll('.history-item');
    historyItems.forEach(item => {
      item.addEventListener('click', function () {
        const index = parseInt(this.getAttribute('data-index'));
        goToHistoryState(index);
      });
    });

    // Scroll to active item
    const activeItem = document.querySelector('.history-item.active');
    if (activeItem) {
      activeItem.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }

  // Go to a specific history state
  function goToHistoryState(index) {
    if (index >= 0 && index < history.length) {
      currentHistoryIndex = index;
      applyState(history[index]);
      updateHistoryPanel();
      updateUndoRedoButtons();
    }
  }

  // Update Undo/Redo button states
  function updateUndoRedoButtons() {
    if (currentHistoryIndex > 0) {
      undoBtn.disabled = false;
    } else {
      undoBtn.disabled = true;
    }

    if (currentHistoryIndex < history.length - 1) {
      redoBtn.disabled = false;
    } else {
      redoBtn.disabled = true;
    }
  }

  // Undo button click
  undoBtn.addEventListener('click', function () {
    if (currentHistoryIndex > 0) {
      currentHistoryIndex--;
      applyState(history[currentHistoryIndex]);
      updateHistoryPanel();
      updateUndoRedoButtons();
    }
  });

  // Redo button click
  redoBtn.addEventListener('click', function () {
    if (currentHistoryIndex < history.length - 1) {
      currentHistoryIndex++;
      applyState(history[currentHistoryIndex]);
      updateHistoryPanel();
      updateUndoRedoButtons();
    }
  });

  // Choose image button
  chooseImgBtn.addEventListener('click', function () {
    fileInput.click();
  });

  // File input change
  fileInput.addEventListener('change', function (event) {
    const file = event.target.files[0];
    if (!file) return;

    preview_img.src = URL.createObjectURL(file);
    preview_img.onload = function () {
      container.classList.remove('disable');
      initializeHistory();
    };
  });

  // Filter buttons
  filterButtons.forEach(button => {
    button.addEventListener('click', function () {
      // Remove active class from all buttons
      filterButtons.forEach(btn => btn.classList.remove('active'));
      // Add active class to clicked button
      this.classList.add('active');
      
      filterNameDisplay.textContent = this.textContent;
      const filterType = this.textContent.toLowerCase();

      // Set slider properties based on filter type
      // Step = 3 for Brightness and Saturation (ODD roll number)
      if (filterType === "brightness") {
        mainSlider.max = 200;
        mainSlider.step = 3; // ODD roll number
        mainSlider.value = brightness;
        filterValueDisplay.textContent = `${brightness}%`;
      } else if (filterType === "saturation") {
        mainSlider.max = 200;
        mainSlider.step = 3; // ODD roll number
        mainSlider.value = saturation;
        filterValueDisplay.textContent = `${saturation}%`;
      } else if (filterType === "contrast") {
        mainSlider.max = 200;
        mainSlider.step = 1;
        mainSlider.value = contrast;
        filterValueDisplay.textContent = `${contrast}%`;
      } else if (filterType === "inversion") {
        mainSlider.max = 100;
        mainSlider.step = 1;
        mainSlider.value = invert;
        filterValueDisplay.textContent = `${invert}%`;
      } else if (filterType === "grayscale") {
        mainSlider.max = 100;
        mainSlider.step = 1;
        mainSlider.value = grayscale;
        filterValueDisplay.textContent = `${grayscale}%`;
      }
    });
  });

  // Main slider input
  mainSlider.addEventListener('input', function () {
    filterValueDisplay.textContent = `${this.value}%`;
    
    const activeButton = document.querySelector('.filter button.active');
    if (!activeButton) return;
    
    const filter = activeButton.textContent.toLowerCase();

    if (filter === "brightness") {
      brightness = parseFloat(this.value);
    } else if (filter === "saturation") {
      saturation = parseFloat(this.value);
    } else if (filter === "contrast") {
      contrast = parseFloat(this.value);
    } else if (filter === "inversion") {
      invert = parseFloat(this.value);
    } else if (filter === "grayscale") {
      grayscale = parseFloat(this.value);
    }

    updateImageFilters();

    // Debounce history save
    clearTimeout(sliderTimeout);
    sliderTimeout = setTimeout(() => {
      const filterName = filter.charAt(0).toUpperCase() + filter.slice(1);
      saveState(filterName, `${this.value}%`);
    }, 300);
  });

  // Rotate buttons
  rotateButtons.forEach(button => {
    button.addEventListener('click', function () {
      let filterType = "";
      let filterValue = "";

      if (this.id === "left") {
        rotate = rotate - 90;
        filterType = "Rotate Left";
        filterValue = "90°";
      } else if (this.id === "right") {
        rotate = rotate + 90;
        filterType = "Rotate Right";
        filterValue = "90°";
      } else if (this.id === "horizontal") {
        horizontalFlip = horizontalFlip * -1;
        filterType = "Flip Horizontal";
        filterValue = horizontalFlip === 1 ? "Normal" : "Flipped";
      } else if (this.id === "vertical") {
        verticalFlip = verticalFlip * -1;
        filterType = "Flip Vertical";
        filterValue = verticalFlip === 1 ? "Normal" : "Flipped";
      }

      updateImageTransform();
      saveState(filterType, filterValue);
    });
  });

  // Sepia slider
  sepiaSlider.addEventListener('input', function () {
    sepiaValue.textContent = `${this.value}%`;
    sepia = parseFloat(this.value);
    updateImageFilters();

    clearTimeout(sepiaTimeout);
    sepiaTimeout = setTimeout(() => {
      saveState("Sepia", `${this.value}%`);
    }, 300);
  });

  // Blur slider
  blurSlider.addEventListener('input', function () {
    blurValue.textContent = `${Math.round(this.value * 10)}%`;
    blur = parseFloat(this.value);
    updateImageFilters();

    clearTimeout(blurTimeout);
    blurTimeout = setTimeout(() => {
      saveState("Blur", `${this.value}px`);
    }, 300);
  });

  // Rotate angle slider
  rotateAngleSlider.addEventListener('input', function () {
    rotateValue.textContent = `${this.value}deg`;
    rotate = parseFloat(this.value);
    updateImageTransform();

    clearTimeout(rotateTimeout);
    rotateTimeout = setTimeout(() => {
      saveState("Rotate", `${this.value}deg`);
    }, 300);
  });

  // Flip slider
  flipSlider.addEventListener('input', function () {
    flipValue.textContent = `${Math.round(this.value * 100)}%`;
    horizontalFlip = parseFloat(this.value);
    verticalFlip = parseFloat(this.value);
    updateImageTransform();

    clearTimeout(flipTimeout);
    flipTimeout = setTimeout(() => {
      saveState("Flip Scale", `${Math.round(this.value * 100)}%`);
    }, 300);
  });

  // Reset filters
  resetBtn.addEventListener('click', function () {
    brightness = 100;
    saturation = 100;
    contrast = 100;
    grayscale = 0;
    invert = 0;
    sepia = 0;
    horizontalFlip = 1;
    verticalFlip = 1;
    rotate = 0;
    blur = 0;

    updateImageFilters();
    updateImageTransform();

    mainSlider.value = 100;
    filterValueDisplay.textContent = "100%";
    sepiaSlider.value = 0;
    sepiaValue.textContent = "0%";
    blurSlider.value = 0;
    blurValue.textContent = "0%";
    rotateAngleSlider.value = 0;
    rotateValue.textContent = "0deg";
    flipSlider.value = 1;
    flipValue.textContent = "100%";

    filterButtons.forEach(btn => btn.classList.remove('active'));
    filterButtons[0].classList.add('active');
    filterNameDisplay.textContent = "Brightness";

    saveState("Reset Filters", "All filters reset");
  });

  // Save image
  saveBtn.addEventListener('click', function () {
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    const img = new Image();
    img.src = preview_img.src;
    
    img.onload = function () {
      canvas.width = img.width;
      canvas.height = img.height;
      
      // Apply filters to canvas context
      ctx.filter = `brightness(${brightness}%) saturate(${saturation}%) contrast(${contrast}%) invert(${invert}%) grayscale(${grayscale}%) blur(${blur}px) sepia(${sepia}%)`;
      
      // Apply transformations
      ctx.translate(canvas.width / 2, canvas.height / 2);
      ctx.rotate((rotate * Math.PI) / 180);
      ctx.scale(horizontalFlip, verticalFlip);
      ctx.drawImage(img, -img.width / 2, -img.height / 2);
      
      // Download image
      const link = document.createElement("a");
      link.href = canvas.toDataURL();
      link.download = "edited-image.png";
      link.click();
    };
  });

  // Initialize history on page load
  initializeHistory();
});