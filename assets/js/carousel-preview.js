(() => {
    if (!window.bootstrap?.Modal || !window.bootstrap?.Carousel) {
        console.warn("The carousel preview requires Bootstrap.");
        return;
    }

    const carousel = document.getElementById("carouselExampleIndicators");
    const slot = carousel.parentElement;
    const expand = slot.querySelector(".carousel-expand");
    const dialog = document.getElementById("carousel-preview");
    const dialogBody = dialog.querySelector(".modal-body");
    const preview = new bootstrap.Modal(dialog);
    const rotation = bootstrap.Carousel.getOrCreateInstance(carousel, { pause: false });
    const drivingSlide = carousel.querySelector(".selfdriving-slide");
    const runnerSlide = carousel.querySelector(".ascii-runner-slide");
    let previewOpen = false;
    let hovered = false;
    let drivingEngaged = false;

    function shouldPause() {
        return previewOpen || hovered || drivingEngaged;
    }

    function updateRotation() {
        if (shouldPause()) {
            rotation.pause();
        } else {
            rotation.cycle();
        }
    }

    function updateAsciiRunner() {
        const frame = runnerSlide.querySelector("iframe");
        if (!runnerSlide.classList.contains("active")) {
            // Removing the iframe stops the WASM loop rather than just hiding it.
            frame?.remove();
        } else if (frame === null) {
            const runner = runnerSlide.querySelector("template").content.firstElementChild.cloneNode(true);
            runner.addEventListener("load", () => {
                runner.contentDocument?.addEventListener("keydown", event => {
                    if (event.key === "Escape" && previewOpen) {
                        preview.hide();
                    }
                });
            });
            runnerSlide.append(runner);
        }
    }

    function moveCarousel(parent, before = null) {
        // A state-preserving move keeps the runner iframe alive in the preview.
        if (typeof parent.moveBefore === "function") {
            parent.moveBefore(carousel, before);
        } else {
            parent.insertBefore(carousel, before);
        }
    }

    carousel.addEventListener("pointerenter", event => {
        if (event.pointerType !== "touch") {
            hovered = true;
            updateRotation();
        }
    });

    carousel.addEventListener("pointerleave", event => {
        if (event.pointerType !== "touch") {
            hovered = false;
            updateRotation();
        }
    });

    function holdDrivingSlide() {
        if (drivingSlide.classList.contains("active")) {
            drivingEngaged = true;
            updateRotation();
        }
    }

    drivingSlide.addEventListener("pointerdown", holdDrivingSlide);
    drivingSlide.addEventListener("focusin", holdDrivingSlide);
    carousel.addEventListener("slid.bs.carousel", event => {
        if (event.relatedTarget !== drivingSlide) {
            drivingEngaged = false;
        }
        updateAsciiRunner();
        updateRotation();
    });

    dialog.addEventListener("show.bs.modal", () => {
        previewOpen = true;
        updateRotation();
        document.documentElement.classList.add("carousel-preview-open");
        expand.setAttribute("aria-expanded", "true");

        slot.style.minHeight = `${slot.offsetHeight}px`;
        moveCarousel(dialogBody);
    });

    dialog.addEventListener("hide.bs.modal", () => {
        expand.setAttribute("aria-expanded", "false");
    });

    dialog.addEventListener("hidden.bs.modal", () => {
        moveCarousel(slot, slot.firstChild);
        slot.style.removeProperty("min-height");
        document.documentElement.classList.remove("carousel-preview-open");
        previewOpen = false;
        updateRotation();
        expand.focus({ preventScroll: true });
    });

    expand.addEventListener("click", () => preview.show(expand));
    carousel.addEventListener("click", event => {
        // Bootstrap restarts its timer when the current indicator is clicked.
        if (shouldPause() && event.target.closest(".carousel-indicators .active")) {
            rotation.pause();
        }
        if (event.defaultPrevented || event.button !== 0 ||
            event.ctrlKey || event.metaKey || event.shiftKey || event.altKey ||
            !event.target.matches(".carousel-item.active:not(.carousel-item-start, .carousel-item-end) > img")) {
            return;
        }

        if (carousel.parentElement === dialogBody) {
            preview.hide();
        } else {
            preview.show(expand);
        }
    });

    const fallingBall = carousel.querySelector("#glcanvas");
    new ResizeObserver(() => {
        // The WebGL demo normally updates its drawing buffer only on a window resize.
        if (fallingBall.clientWidth > 0 && fallingBall.clientHeight > 0) {
            window.dispatchEvent(new Event("resize"));
        }
    }).observe(fallingBall);

    carousel.classList.add("carousel-preview-enabled");
    expand.hidden = false;
    updateAsciiRunner();
    updateRotation();
})();
