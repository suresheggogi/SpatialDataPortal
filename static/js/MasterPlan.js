
// ============================================================
// OPEN STREET MAP
// ============================================================

var osmLayer = L.tileLayer(
    "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
    {
        attribution: "&copy; OpenStreetMap contributors"
    }
);


// ============================================================
// ESRI SATELLITE
// ============================================================

var satelliteLayer = L.tileLayer(
    "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    {
        maxZoom: 30,
        attribution: "Tiles &copy; Esri"
    }
);


// ============================================================
// TERRAIN
// ============================================================

var terrainLayer = L.tileLayer(
    "https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png",
    {
        maxZoom: 30,
        attribution: "&copy; OpenTopoMap"
    }
);


// ============================================================
// REMOVE ALL BASEMAPS
// ============================================================

function NoMap() {

    if (map.hasLayer(satelliteLayer)) {
        map.removeLayer(satelliteLayer);
    }

    if (map.hasLayer(terrainLayer)) {
        map.removeLayer(terrainLayer);
    }

    if (map.hasLayer(osmLayer)) {
        map.removeLayer(osmLayer);
    }

}


// ============================================================
// TREE MENU
// ============================================================

function toggleTree(id, element) {

    var tree = document.getElementById(id);
    var arrow = element.querySelector(".arrow");

    if (!tree || !arrow) {
        return;
    }

    if (tree.style.display === "block") {

        tree.style.display = "none";

        arrow.classList.remove("fa-minus");
        arrow.classList.add("fa-plus");

    }

    else {

        tree.style.display = "block";

        arrow.classList.remove("fa-plus");
        arrow.classList.add("fa-minus");

    }

}


// ============================================================
// MAP
// ============================================================

var map = L.map("map").setView([18.850, 78.6245], 21);


// ============================================================
// CUSTOM MASTER PLAN PANE
// ============================================================

map.createPane("masterPlanPane");

map.getPane("masterPlanPane").style.zIndex = 450;


// ============================================================
// DEFAULT BASEMAP: NONE
// ============================================================

NoMap();


// ============================================================
// LAYER BOUNDS
// ============================================================

const MasterPlanboundary = {

    Res: L.latLngBounds(
        [18.81864569, 78.58701955],
        [18.88863898, 78.65470922]
    )

};


// ============================================================
// ZOOM TO LAYER
// ============================================================

function zoomToLayer(layerName) {

    if (MasterPlanboundary[layerName]) {

        map.fitBounds(
            MasterPlanboundary[layerName]
        );

    }

}


// ============================================================
// GEOSERVER WMS URL
// ============================================================

var geoserverURL =
    "http://104.233.217.252:8080/geoserver/wms";


// ============================================================
// METPALLY MASTER PLAN WMS
// ============================================================

var layerName = "SpatialData:metpally_plu";

var MasterPlan = L.tileLayer.wms(geoserverURL, {

    layers: layerName,
    styles: "",
    format: "image/png",
    transparent: true,
    version: "1.1.1",

    // IMPORTANT: Display above all basemaps
    pane: "masterPlanPane"

});


// Add WMS layer to map

MasterPlan.addTo(map);


// ============================================================
// WMS ERROR DEBUGGING
// ============================================================

MasterPlan.on("tileerror", function(e) {

    console.error("GeoServer WMS Tile Error:", e);

});

MasterPlan.on("tileload", function() {

    console.log("MasterPlan WMS tile loaded successfully.");

});


// ============================================================
// SHOW / HIDE LAYER
// ============================================================

function Showlayer(icon, layerType) {

    var layer;

    // ----------------------------------------
    // SELECT LAYER
    // ----------------------------------------

    switch (layerType) {

        case "MasterPlan":

            layer = MasterPlan;

            break;

        default:

            return;

    }


    // ----------------------------------------
    // TOGGLE LAYER
    // ----------------------------------------

    if (map.hasLayer(layer)) {

        map.removeLayer(layer);

    }

    else {

        layer.addTo(map);

        layer.bringToFront();

    }


    // ----------------------------------------
    // SYNC EYE ICON
    // ----------------------------------------

    if (map.hasLayer(layer)) {

        icon.classList.remove("fa-eye-slash");

        icon.classList.add("fa-eye");

    }

    else {

        icon.classList.remove("fa-eye");

        icon.classList.add("fa-eye-slash");

    }

}


// ============================================================
// KEEP WMS LAYERS ON TOP
// ============================================================

function keepWMSOnTop() {

    if (map.hasLayer(MasterPlan)) {

        MasterPlan.bringToFront();

    }

}


// ============================================================
// MAP CLICK
// ============================================================

map.on("click", function(e) {

    // ----------------------------------------
    // METPALLY MASTER PLAN
    // ----------------------------------------

    if (map.hasLayer(MasterPlan)) {

        getFeatureInfo(
            e,
            MasterPlan,
            "SpatialData:metpally_plu"
        );

    }

    // ----------------------------------------
    // NO WMS
    // ----------------------------------------

    else {

        console.log("No WMS layer is active.");

    }

});


// ============================================================
// HTML ESCAPE
// ============================================================

function escapeHTML(value) {

    return String(value == null ? "" : value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");

}


// ============================================================
// GET FEATURE INFO
// ============================================================

function getFeatureInfo(evt, layer, layerName) {

    var attrTable = document.getElementById("attr-table1");

    if (!attrTable) {

        return;

    }


    // ----------------------------------------
    // MAP PIXEL COORDINATES
    // ----------------------------------------

    var point = map.latLngToContainerPoint(evt.latlng);

    var size = map.getSize();


    // ----------------------------------------
    // MAP BOUNDS IN EPSG:3857
    // ----------------------------------------

    var bounds = map.getBounds();

    var sw = map.options.crs.project(
        bounds.getSouthWest()
    );

    var ne = map.options.crs.project(
        bounds.getNorthEast()
    );

    var bbox = [
        sw.x,
        sw.y,
        ne.x,
        ne.y
    ].join(",");


    // ----------------------------------------
    // GET FEATURE INFO PARAMETERS
    // ----------------------------------------

    var params = {

        service: "WMS",

        version: "1.1.1",

        request: "GetFeatureInfo",

        layers: layerName,

        query_layers: layerName,

        styles: "",

        srs: "EPSG:3857",

        bbox: bbox,

        width: size.x,

        height: size.y,

        format: "image/png",

        transparent: true,

        info_format: "application/json",

        feature_count: 1,

        x: Math.round(point.x),

        y: Math.round(point.y)

    };


    var url = layer._url +
        L.Util.getParamString(params);


    // ----------------------------------------
    // FETCH FEATURE INFO
    // ----------------------------------------

    attrTable.innerHTML =
        "<h3>Attributes</h3><p>Loading...</p>";


    fetch(url)

        .then(function(response) {

            if (!response.ok) {

                throw new Error(
                    "GeoServer HTTP error: " + response.status
                );

            }

            return response.json();

        })

        .then(function(data) {

            if (
                !data.features ||
                data.features.length === 0
            ) {

                attrTable.innerHTML =
                    "<h3>Attributes</h3>" +
                    "<p>No feature selected.</p>";

                return;

            }


            // --------------------------------
            // FEATURE PROPERTIES
            // --------------------------------

            var properties =
                data.features[0].properties;


            // --------------------------------
            // MASTER PLAN POPUP
            // --------------------------------

            if (layerName === "SpatialData:metpally_plu") {

                L.popup()

                    .setLatLng(evt.latlng)

                    .setContent(
                        "<b>Class:</b> " +
                        escapeHTML(properties.class_m)
                    )

                    .openOn(map);

            }


            // --------------------------------
            // ATTRIBUTE TABLE
            // --------------------------------

            var html = "<h3>Attributes</h3>";

            html += "<table>";

            html +=
                "<tr>" +
                "<th>Field</th>" +
                "<th>Value</th>" +
                "</tr>";


            for (var key in properties) {

                if (
                    Object.prototype.hasOwnProperty.call(
                        properties,
                        key
                    )
                ) {

                    html += "<tr>";

                    html +=
                        "<td>" +
                        escapeHTML(key) +
                        "</td>";

                    html +=
                        "<td>" +
                        escapeHTML(properties[key]) +
                        "</td>";

                    html += "</tr>";

                }

            }


            html += "</table>";

            attrTable.innerHTML = html;

        })

        .catch(function(error) {

            console.error(
                "GetFeatureInfo Error:",
                error
            );

            attrTable.innerHTML =
                "<h3>Attributes</h3>" +
                "<p>Error loading attributes.</p>";

        });

}


// ============================================================
// BASEMAP - OSM
// ============================================================

function showOSM() {

    NoMap();

    osmLayer.addTo(map);

    keepWMSOnTop();

}


// ============================================================
// BASEMAP - SATELLITE
// ============================================================

function showSatellite() {

    NoMap();

    satelliteLayer.addTo(map);

    keepWMSOnTop();

}


// ============================================================
// BASEMAP - TERRAIN
// ============================================================

function showTerrain() {

    NoMap();

    terrainLayer.addTo(map);

    keepWMSOnTop();

}


// ============================================================
// AUTOMATICALLY KEEP WMS ABOVE BASEMAP
// ============================================================

map.on("layeradd", function() {

    keepWMSOnTop();

});


// ============================================================
// END
// ============================================================
