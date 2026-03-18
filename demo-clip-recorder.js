const this_script = document.currentScript;
const on_screen_controls = this_script.dataset.onScreenControls;

let media_recorder = null;
let recorded_chunks = null;
let stream = null;
let current_clip_title = "demo-clip";

if(on_screen_controls != undefined) {
    add_controls();
} else {
    start_clip();
}
async function start_clip() {
    if(media_recorder != null || recorded_chunks != null) return;
    stream = await get_stream();
    media_recorder = new MediaRecorder(stream, { mimeType: 'video/webm' });
    recorded_chunks = [];
    media_recorder.ondataavailable = (e) => {
        console.log("data available, size:", e.data.size);
        if (e.data.size > 0) {
            recorded_chunks.push(e.data);
        }
    };
    media_recorder.onstop = () => {
        console.log("media_recorder.onstop");
        stream.getTracks().forEach(track => track.stop());
        save_recording();
        set_button_status(false);
        media_recorder = null;
        recorded_chunks = null;
    };
    media_recorder.start();
    set_button_status(true);
}
async function get_stream() {
    const cursor_option = this_script.dataset.hideCursor === undefined ? "always" : "never";
    console.log("Cursor: " + this_script.dataset.hideCursor + " | " + cursor_option);
    const display_media_options = {
        video: {
            cursor: cursor_option,
        },
        preferCurrentTab: true,
        audio: true,
    };
    const stream = await navigator.mediaDevices.getDisplayMedia(display_media_options);
    const video_track = stream.getVideoTracks()[0];
    const clip_targets = document.querySelectorAll('[data-demo-clip-src]');
    const src_data = clip_targets[0].dataset.demoClipSrc;
    current_clip_title = src_data.length > 0 ? src_data : "demo-clip"
    const target_element = clip_targets[0];
    const crop_target = await CropTarget.fromElement(target_element);
    await video_track.cropTo(crop_target);
    return stream;
}

async function stop_clip() {
    if(media_recorder == null || recorded_chunks == null) return;
    media_recorder.stop();
}
function save_recording() {
    const blob = new Blob(recorded_chunks, { type: 'video/webm' });
    const url = URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = url;
    a.download = current_clip_title + '.webm';
    a.click();
}

function add_controls() {
    const controls_div = document.createElement("div");
    controls_div.style.width = "fit-content";
    controls_div.style.marginLeft = "auto";
    controls_div.style.marginRight = "auto";
    controls_div.style.backgroundColor = "#003c6b";
    controls_div.style.color = "#fac500";
    controls_div.style.padding = "25px";
    controls_div.style.borderRadius = "10px";

    const controls_h1 = document.createElement("h1");
    controls_h1.innerHTML = "Demo Clip Recorder"
    controls_h1.style.margin = "10px";
    controls_h1.style.marginTop = "0px";

    const controls_button_div = document.createElement("div");
    controls_button_div.style.width = "fit-content";
    controls_button_div.style.marginLeft = "auto";
    controls_button_div.style.marginRight = "auto";

    const start_clip_button = document.createElement("button");
    start_clip_button.id = "start-demo-clip-button";
    start_clip_button.style.fontSize = "25px";
    start_clip_button.innerHTML = "Start Clip";
    start_clip_button.style.marginLeft = "10px";
    start_clip_button.style.marginRight = "10px";
    start_clip_button.onclick = start_clip;

    const stop_clip_button = document.createElement("button");
    stop_clip_button.id = "stop-demo-clip-button";
    stop_clip_button.style.fontSize = "25px";
    stop_clip_button.innerHTML = "Stop Clip";
    stop_clip_button.style.marginLeft = "10px";
    stop_clip_button.style.marginRight = "10px";
    stop_clip_button.disabled = true;
    stop_clip_button.onclick = stop_clip;

    controls_button_div.append(start_clip_button);
    controls_button_div.append(stop_clip_button);

    controls_div.append(controls_h1);
    controls_div.append(controls_button_div);

    document.body.prepend(controls_div);
}

function set_button_status(recording) {
    const start_button = document.getElementById("start-demo-clip-button");
    if(start_button != null && start_button != undefined) {
        start_button.disabled = recording;
    }
    const stop_button = document.getElementById("stop-demo-clip-button");
    if(stop_button != null && stop_button != undefined) {
        stop_button.disabled = !recording;
    }
}