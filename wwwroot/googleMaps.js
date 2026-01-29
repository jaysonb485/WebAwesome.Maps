// Local cache for library classes to avoid repeated imports
let MapClass = null;
let AdvancedMarkerElementClass = null; // Optional: If you want to use Advanced Markers
let MarkerClass = null; // Keeping Legacy Marker for compatibility with your existing data
let PlaceAutocompleteElementClass = null;

let _mapsElementDict = [];
let _placesElementDict = [];
let _mapsMarkers = [];

// Helper to ensure the Google Maps bootstrap loader is present
// This replaces the manual script tag injection with the modern inline loader pattern
const ensureGoogleLoader = (key) => {
    (function (g) { var h, a, k, p = "The Google Maps JavaScript API", c = "google", l = "importLibrary", q = "__ib__", m = document, b = window; b = b[c] || (b[c] = {}); var d = b.maps || (b.maps = {}), r = new Set, e = new URLSearchParams, u = () => h || (h = new Promise(async (f, n) => { await (a = m.createElement("script")); e.set("libraries", [...r] + ""); for (k in g) e.set(k.replace(/[A-Z]/g, t => "_" + t[0].toLowerCase()), g[k]); e.set("callback", c + ".maps." + q); a.src = `https://maps.googleapis.com/maps/api/js?` + e; d[q] = f; a.onerror = () => h = n(Error(p + " could not load.")); a.nonce = m.querySelector("script[nonce]")?.nonce || ""; m.head.append(a) })); d[l] ? console.warn(p + " only loads once. Ignoring:", g) : d[l] = (f, ...n) => r.add(f) && u().then(() => d[l](f, ...n)) })({
        key: key,
        v: "weekly",
    });
};

export async function init(key, elementId, dotnetRef, backgroundColor, controlSize, usePlacesLibrary) {
    if (!key || !elementId || !dotnetRef) {
        return;
    }

    ensureGoogleLoader(key);

    storeElementIdWithDotnetRef(_mapsElementDict, elementId, dotnetRef, backgroundColor, controlSize);

    // Dynamic Import of Libraries
    if (!MapClass) {
        const mapsLib = await google.maps.importLibrary("maps");
        MapClass = mapsLib.Map;
        // We import the legacy Marker to match your existing data structure (icon, drag, etc.)
        // To use AdvancedMarkerElement, you would need to change how you define marker icons.
        MarkerClass = (await google.maps.importLibrary("marker")).Marker;
    }

    // Initialize the map for this element
    await initializeGoogleMap(elementId);
}

export async function initAutocomplete(key, searchboxId, containerElementId, dotnetRef) {
    if (!key || !searchboxId || !containerElementId || !dotnetRef) {
        return;
    }

    ensureGoogleLoader(key);

    storeSearchElementIdWithDotnetRef(_placesElementDict, searchboxId, containerElementId, dotnetRef);

    // Dynamic Import of Places Library
    if (!PlaceAutocompleteElementClass) {
        const placesLib = await google.maps.importLibrary("places");
        PlaceAutocompleteElementClass = placesLib.PlaceAutocompleteElement;
    }

    // Initialize the autocomplete for this element
    await initializeSearchBox(searchboxId);
}

async function initializeSearchBox(searchBoxId) {
    // Find the stored data
    let itemDict = _placesElementDict.find(x => x.value.searchBoxId === searchBoxId);
    if (!itemDict) return;

    let elementId = itemDict.key;
    let item = itemDict.value;

    // The "New Places API" uses a Web Component (gmp-place-autocomplete)
    // We attach it to the DOM container provided by elementId
    const container = document.getElementById(elementId);
    if (!container) return;

    // Clear container if needed or simply append
    container.innerHTML = '';

    // Create the Autocomplete Web Component
    const autocompleteElement = new PlaceAutocompleteElementClass();
    autocompleteElement.locationBias = 'IP_BIAS';

    autocompleteElement.id = searchBoxId; // Assign the ID provided by Blazor

    // Configure styling or classes if necessary
    autocompleteElement.classList.add("form-control"); // Example styling

    // Append to DOM
    container.appendChild(autocompleteElement);

    // Add Event Listener for the New API (gmp-places-select)
    autocompleteElement.addEventListener("gmp-select", async ({ placePrediction }) => {
        console.log(placePrediction);

        const place = placePrediction.toPlace();

        console.log(place);

        if (!place) return;

        // With the New API, we must fetch the fields we need explicitly
        await place.fetchFields({
            fields: ['displayName', 'formattedAddress', 'location', 'addressComponents'],
        });

        // Map the new Place object to a structure your .NET code expects
        // Note: New API uses 'location' (LatLng), legacy used 'geometry.location'
        const result = {
            name: place.displayName,
            formatted_address: place.formattedAddress,
            address_components: place.addressComponents
        };

        console.log(result);

        // You might need to adjust your C# method to accept this structure
        // or we can manually map it to the exact legacy JSON format if strictly required.
        item.ref.invokeMethodAsync("PlacesChanged", result, elementId);
    });

    item.ref.invokeMethodAsync("PlacesInitialized", elementId);
}

async function initializeGoogleMap(elementId) {
    let itemDict = _mapsElementDict.find(x => x.key === elementId);
    if (!itemDict || itemDict.value.map) return; // Map already created or not found

    let mapInfo = itemDict.value;
    const mapElement = document.getElementById(elementId);

    if (!mapElement) return;

    // Create Map using the imported MapClass
    let map = new MapClass(mapElement, {
        backgroundColor: mapInfo.bgColor,
        controlSize: mapInfo.ctrSize,
        mapId: "DEMO_MAP_ID" // Required for Advanced Markers / Modern Features
    });

    map.elementId = elementId;
    itemDict.value.map = map;

    // --- Attach Event Listeners (Logic remains mostly the same, just simplified) ---
    attachMapEventListeners(map, itemDict.value.ref);

    // Notify .NET
    itemDict.value.ref.invokeMethodAsync("MapInitialized", elementId);
}

function attachMapEventListeners(map, dotnetRef) {
    // Helper for mouse events
    const mouseEventHandler = (e, method) => {
        if (!e) return;
        let coord = e.latLng ? e.latLng.toJSON() : null;
        let arg = coord ? { Latitude: coord.lat, Longitude: coord.lng } : null;
        dotnetRef.invokeMethodAsync(method, arg);
    };

    map.addListener("click", (e) => mouseEventHandler(e, "MapClicked"));
    map.addListener("dblclick", (e) => mouseEventHandler(e, "MapDoubleClicked"));
    map.addListener("contextmenu", (e) => mouseEventHandler(e, "MapContextMenu"));
    map.addListener("mouseup", (e) => mouseEventHandler(e, "MapMouseUp"));
    map.addListener("mousedown", (e) => mouseEventHandler(e, "MapMouseDown"));
    map.addListener("mousemove", (e) => mouseEventHandler(e, "MapMouseMove"));

    map.addListener("center_changed", () => {
        const c = map.getCenter();
        if (c) dotnetRef.invokeMethodAsync("MapCenterChanged", { Latitude: c.lat(), Longitude: c.lng() });
    });

    map.addListener("zoom_changed", () => dotnetRef.invokeMethodAsync("MapZoomChanged", map.getZoom()));
    map.addListener("dragend", () => {
        const c = map.getCenter();
        if (c) dotnetRef.invokeMethodAsync("MapDragEnd", { Latitude: c.lat(), Longitude: c.lng() });
    });

    // ... (You can re-add the other listeners like heading, tilt, idle here following the pattern)
    map.addListener("idle", () => dotnetRef.invokeMethodAsync("MapIdle"));
    map.addListener("tilesloaded", () => dotnetRef.invokeMethodAsync("MapTilesLoaded"));
}

// --- Data Management Helpers ---

function storeSearchElementIdWithDotnetRef(dict, searchBoxId, elementId, dotnetRef) {
    if (!dict.find(x => x.key === elementId)) {
        dict.push({
            key: elementId,
            value: { ref: dotnetRef, searchBoxId: searchBoxId, elementId: elementId }
        });
    }
}

function storeElementIdWithDotnetRef(dict, elementId, dotnetRef, backgroundColor, controlSize) {
    if (!dict.find(x => x.key === elementId)) {
        dict.push({
            key: elementId,
            value: { ref: dotnetRef, map: null, bgColor: backgroundColor, ctrSize: controlSize }
        });
    }
}

function getElementIdWithDotnetRef(dict, elementId) {
    const item = dict.find(x => x.key === elementId);
    return item ? item.value : null;
}

function removeElementIdWithDotnetRef(dict, elementId) {
    const index = dict.findIndex(x => x.key === elementId);
    if (index > -1) dict.splice(index, 1);
}

// --- Exported Helper Functions ---

export function setCenterCoords(elementId, latitude, longitude) {
    let item = getElementIdWithDotnetRef(_mapsElementDict, elementId);
    if (item && item.map) {
        item.map.setCenter({ lat: latitude, lng: longitude });
    }
}

// ... (Retain your other getters/setters like setZoom, setHeading, etc.) ...

export function createMarkers(elementId, markers) {
    let item = getElementIdWithDotnetRef(_mapsElementDict, elementId);
    if (item && item.map && markers) {
        markers.forEach(markerData => {
            // Using the loaded MarkerClass
            let marker = new MarkerClass({
                map: item.map,
                position: { lat: markerData.position.latitude, lng: markerData.position.longitude },
                title: markerData.title,
                draggable: markerData.draggable,
                label: markerData.label,
                icon: markerData.icon,
                // optimized: markerData.optimized // property availability depends on version
            });

            // Assign ID for tracking
            marker.id = markerData.id;
            _mapsMarkers.push(marker);

            marker.addListener("click", () => {
                item.ref.invokeMethodAsync("MarkerClicked", markerData.id);
            });

            if (markerData.draggable) {
                marker.addListener("dragend", () => {
                    const pos = marker.getPosition().toJSON();
                    item.ref.invokeMethodAsync("MarkerDragEnd", markerData.id, { Latitude: pos.lat, Longitude: pos.lng });
                });
            }
        });
    }
}

export function removeMarkers(elementId, markers) {
    let item = getElementIdWithDotnetRef(_mapsElementDict, elementId);
    if (item && item.map && markers) {
        markers.forEach(markerData => {
            const index = _mapsMarkers.findIndex(m => m.id === markerData.id);
            if (index > -1) {
                _mapsMarkers[index].setMap(null);
                _mapsMarkers.splice(index, 1);
            }
        });
    }
}

export async function disposeAutocomplete(elementId) {
    let item = getElementIdWithDotnetRef(_placesElementDict, elementId);
    if (item) {
        const el = document.getElementById(item.searchBoxId); // The ID we assigned to the web component
        if (el) el.remove(); // Remove the web component from DOM
        item.ref = null;
        removeElementIdWithDotnetRef(_placesElementDict, elementId);
    }
}

export function dispose(elementId) {
    let item = getElementIdWithDotnetRef(_mapsElementDict, elementId);
    if (item) {
        item.map = null;
        item.ref = null;
        removeElementIdWithDotnetRef(_mapsElementDict, elementId);
    }
}