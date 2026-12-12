// ================================
// TREE MENU
// ================================
function toggleTree(id, element) {

    let tree = document.getElementById(id);
    let arrow = element.querySelector(".arrow");

    if (tree.style.display == "block") {
        tree.style.display = "none";
        arrow.classList.remove("fa-minus");
        arrow.classList.add("fa-plus");
    } else {
        tree.style.display = "block";
        arrow.classList.remove("fa-plus");
        arrow.classList.add("fa-minus");
    }
}


// ================================
// MAP
// ================================
var map = L.map('map').setView([17.1, 79.3], 8);


// ================================
// ZOOMING
// ================================
// NOTE: State, District, Mandal and Village still use the ULB-area bounds
// as placeholders. Replace them with their real bounds when you have them.
const layerBounds = {
    State:    L.latLngBounds([[18.699940795454157, 78.5006330219195], [18.915862175154455, 78.72873390726926]]),
    District: L.latLngBounds([[18.699940795454157, 78.5006330219195], [18.915862175154455, 78.72873390726926]]),
    Mandal:   L.latLngBounds([[18.699940795454157, 78.5006330219195], [18.915862175154455, 78.72873390726926]]),
    Village:  L.latLngBounds([[18.699940795454157, 78.5006330219195], [18.915862175154455, 78.72873390726926]]),
    ULB:      L.latLngBounds([[18.8053719066904, 78.57066741262234], [18.90120153755063, 78.67192986289551]]),
    Ward:     L.latLngBounds([[18.80113105830372, 78.58253171643538], [18.897460702437698, 78.68432010627626]])
};

function zoomToLayer(layerName) {
    if (layerBounds[layerName]) {
        map.fitBounds(layerBounds[layerName]);
    }
}


// ================================
// WMS BOUNDARY LAYERS
// ================================
var stateBoundaryLayer = L.tileLayer.wms(
    "http://104.233.209.179:8080/geoserver/AdminBoundarys/wms",
    {
        layers: "AdminBoundarys:State_Boundary",
        format: "image/png",
        transparent: true
    }
);

var districtBoundaryLayer = L.tileLayer.wms(
    "http://104.233.209.179:8080/geoserver/AdminBoundarys/wms",
    {
        layers: "AdminBoundarys:District_Boundary",
        format: "image/png",
        transparent: true
    }
);

var mandalBoundaryLayer = L.tileLayer.wms(
    "http://104.233.209.179:8080/geoserver/SpatialDataPortalDB/wms",
    {
        layers: "SpatialDataPortalDB:mandal_boundary",
        format: "image/png",
        transparent: true
    }
);

var villageBoundaryLayer = L.tileLayer.wms(
    "http://104.233.217.252:8080/geoserver/SpatialData/wms",
    {
        layers: "SpatialData:village_boundary",
        format: "image/png",
        transparent: true
    }
);

// ULB layer: same simple options as the others (Leaflet requests EPSG:3857)
var ULBBoundary = L.tileLayer.wms(
    "http://104.233.217.252:8080/geoserver/SpatialData/wms",
    {
        layers: "SpatialData:ulb_boundary2",
        format: "image/png",
        transparent: true
    }
);

var WardBoundaryLayer = L.tileLayer.wms(
    "http://104.233.217.252:8080/geoserver/SpatialData/wms",
    {
        layers: "SpatialData:wardboundry_2", 
        format: "image/png",
        transparent: true
    }
);


// ================================
// SHOW / HIDE LAYERS (eye icon)
// ================================
function Showlayer(icon, layerType) {

    var layer;

    switch (layerType) {
        case "state":
        case "State":
            layer = stateBoundaryLayer;
            break;
        case "District":
            layer = districtBoundaryLayer;
            break;
        case "Mandal":
            layer = mandalBoundaryLayer;
            break;
        case "Village":
            layer = villageBoundaryLayer;
            break;
        case "ULBBoundary":
            layer = ULBBoundary;
            break;
        case "Ward":
            layer = WardBoundaryLayer;
            break;
        default:
            return;
    }

    // Decide from the map's real state, not from the icon's CSS classes
    if (map.hasLayer(layer)) {
        map.removeLayer(layer);
        icon.classList.remove("fa-eye");
        icon.classList.add("fa-eye-slash");
    } else {
        layer.addTo(map);
        layer.bringToFront();
        icon.classList.remove("fa-eye-slash");
        icon.classList.add("fa-eye");
    }
}


// ================================
// MAP CLICK -> FEATURE INFO
// (top-most / most detailed active layer wins)
// ================================
map.on("click", function (e) {

    var priority = [
        villageBoundaryLayer,
        ULBBoundary,
        WardBoundaryLayer,
        mandalBoundaryLayer,
        districtBoundaryLayer,
        stateBoundaryLayer
    ];

    for (var i = 0; i < priority.length; i++) {
        if (map.hasLayer(priority[i])) {
            getFeatureInfo(e, priority[i]);
            return;
        }
    }

    console.log("No WMS layer is active.");
});


// ================================
// HELPERS
// ================================
function escapeHtml(value) {
    return String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function showAttributeMessage(message) {
    var box = document.getElementById("attr-table1");
    if (box) {
        box.innerHTML = "<h3>Attributes</h3><p>" + message + "</p>";
    }
}


// ================================
// GET ATTRIBUTES ON CLICK
// ================================
function getFeatureInfo(evt, layer) {

    var crs = map.options.crs;                       // EPSG:3857 by default
    var bounds = map.getBounds();
    var sw = crs.project(bounds.getSouthWest());
    var ne = crs.project(bounds.getNorthEast());
    var size = map.getSize();
    var point = map.latLngToContainerPoint(evt.latlng);

    // Layer name is read from the layer itself, so it can never mismatch
    var layerName = layer.wmsParams.layers;

    var url = layer._url + L.Util.getParamString({
        service: "WMS",
        version: "1.1.1",
        request: "GetFeatureInfo",
        srs: crs.code,
        styles: "",
        format: "image/png",
        transparent: true,

        bbox: [sw.x, sw.y, ne.x, ne.y].join(","),
        width: size.x,
        height: size.y,

        layers: layerName,
        query_layers: layerName,

        info_format: "application/json",
        feature_count: 1,

        x: Math.round(point.x),
        y: Math.round(point.y)
    });

    fetch(url)
        .then(function (response) { return response.json(); })
        .then(function (data) {

            if (!data.features || data.features.length === 0) {
                showAttributeMessage("No feature selected.");
                return;
            }

            var properties = data.features[0].properties;

            if (layerName === "SpatialData:wardboundry_2") {
                L.popup()
                    .setLatLng(evt.latlng)
                    .setContent("<b>Ward Name:</b> " + escapeHtml(properties.name))
                    .openOn(map);
            }

            if (layerName === "SpatialData:village_boundary") {
                L.popup()
                    .setLatLng(evt.latlng)
                    .setContent("<b>Mandal Name:</b> " + escapeHtml(properties.MANDAL_NAM))
                    .openOn(map);
            }

            var html = "<h3>Attributes</h3>";
            html += "<table>";
            html += "<tr><th>Field</th><th>Value</th></tr>";

            for (var key in properties) {
                html += "<tr>";
                html += "<td>" + escapeHtml(key) + "</td>";
                html += "<td>" + escapeHtml(properties[key]) + "</td>";
                html += "</tr>";
            }

            html += "</table>";

            document.getElementById("attr-table1").innerHTML = html;
        })
        .catch(function (error) {
            console.log(error);
            showAttributeMessage("Error loading attributes.");
        });
}


// ================================
// BASEMAPS
// ================================
var osmLayer = L.tileLayer(
    'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    {
        maxZoom: 22,
        attribution: '&copy; OpenStreetMap contributors'
    }
);

var satelliteLayer = L.tileLayer(
    'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    {
        maxZoom: 22,
        attribution: 'Tiles &copy; Esri'
    }
);

var terrainLayer = L.tileLayer(
    'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
    {
        maxZoom: 22,
        attribution: '&copy; OpenTopoMap'
    }
);

function setBasemap(activeLayer) {
    [osmLayer, satelliteLayer, terrainLayer].forEach(function (l) {
        if (l !== activeLayer && map.hasLayer(l)) {
            map.removeLayer(l);
        }
    });

    if (activeLayer && !map.hasLayer(activeLayer)) {
        activeLayer.addTo(map);
        activeLayer.bringToBack();   // keep basemap below the WMS layers
    }
}

function showOSM()       { setBasemap(osmLayer); }
function showSatellite() { setBasemap(satelliteLayer); }
function showTerrain()   { setBasemap(terrainLayer); }
function NoMap()         { setBasemap(null); }


// ================================
// INITIALIZE DEFAULT LAYER STATE
// ================================
document.addEventListener("DOMContentLoaded", function () {

    ULBBoundary.addTo(map);
    ULBBoundary.bringToFront();
    zoomToLayer('ULB');

    var ulbIcon = document.querySelector('[onclick*="ULBBoundary"]') || document.getElementById("ulb-icon");
    if (ulbIcon) {
        ulbIcon.classList.add("fa-eye");
        ulbIcon.classList.remove("fa-eye-slash");
    }

    var otherIcons = document.querySelectorAll('[onclick*="Showlayer"]:not([onclick*="ULBBoundary"])');
    otherIcons.forEach(function (icon) {
        icon.classList.add("fa-eye-slash");
        icon.classList.remove("fa-eye");
    });
});