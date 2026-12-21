"""Run against the built release module with local fixtures and a mock HA host."""
import os
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


def serve(route):
    url = route.request.url
    if url == "https://dashboard.test/":
        return route.fulfill(content_type="text/html", body="""<!doctype html>
        <meta charset=utf-8><style>body{margin:0;background:#101118}
        main{width:480px;padding:12px}aside{width:320px}</style>
        <main></main><aside></aside>""")
    if url.startswith("https://dashboard.test/local/"):
        return route.fulfill(content_type="image/svg+xml", path=ROOT / "tests/showcar.svg")
    raise AssertionError(f"Unexpected request to {url}")


SETUP = """() => {
  customElements.define('ha-selector', class extends HTMLElement {});
  const Type=customElements.get('autopulse-card');
  window.main=document.querySelector('main');
  window.card=new Type();
  window.editor=Type.getConfigElement();
  window.calls=[];
  window.media=[];
  window.details=[];
  window.ha={
    states:{},
    callService:(d,s,data)=>calls.push([d,s,data.entity_id]),
    callWS:async q=>{media.push(q);return {url:'/local/vehicle.svg?signed=1'}}
  };
  window.config={type:'custom:autopulse-card',image:'/local/vehicle.svg'};
  for(const [key,domain,state] of [
    ['soc','sensor','76'],['range','sensor','284'],['odometer','sensor','18432'],
    ['charge','sensor','yes'],['cabin','sensor','20.5'],['pressure','sensor','2.4'],
    ['lock','lock','locked'],['climate','switch','on'],['defrost','switch','off'],
    ['port','cover','open'],['driver','switch','on'],['passenger','switch','off'],
    ['wheel','switch','on'],['trunk','cover','closed'],['windows','cover','closed'],
    ['lights','light','off'],['mirrors','switch','off'],['alarm','switch','on']]){
    const id=domain+'.vehicle_'+key;
    ha.states[id]={entity_id:id,state,attributes:{friendly_name:key}};
    config[key]=id;
  }
  main.append(card);
  document.querySelector('aside').append(editor);
  document.addEventListener('hass-more-info',e=>details.push(e.detail.entityId));
  document.addEventListener('config-changed',e=>{
    window.config=e.detail.config;
    card.setConfig(config);
  });
  card.hass=ha;
  card.setConfig(Type.getStubConfig());
  editor.setConfig(config);
  editor.hass=ha;
}"""


def layouts(page):
    assert page.locator("autopulse-card .setup").count() == 1
    page.evaluate("card.setConfig(config)")
    assert page.locator("autopulse-card .d14").count() == 1
    page.locator(".vehicle img").evaluate("img=>img.decode()")
    if "--preview" in sys.argv:
        page.locator("main").screenshot(path=ROOT / "assets/preview.png")
    issues = page.evaluate("""() => {
      const bad=[];
      for (const width of [300,360,400,480,620]) {
        main.style.width=width+'px';
        for (let design=1; design<=20; design++){
          card.setConfig({...config,design});
          const root=card.shadowRoot, box=root.querySelector('.ap');
          const picture=root.querySelector('.vehicle img');
          const buttons=[...root.querySelectorAll('.control')];
          const sensors=[...root.querySelectorAll('.info')];
          if (buttons.length!==12 || sensors.length!==6 || box.scrollWidth>width+1 ||
              picture.clientHeight===0 || getComputedStyle(picture).objectFit!=='contain' ||
              card.getCardSize()!==Math.ceil(card.getBoundingClientRect().height/50))
            bad.push([width,design,'geometry']);
          const area=box.getBoundingClientRect();
          for(const b of [...buttons,...sensors]){
            const r=b.getBoundingClientRect();
            if(r.width<1 || r.height<1 || r.right>area.right+1 || r.left<area.left-1)
              bad.push([width,design,b.dataset.key]);
          }
        }
      }
      main.style.width='480px';
      card.setConfig(config);
      return bad;
    }""")
    assert not issues, issues
    print("All 20 designs, five column widths, 12 controls and six readings passed.")


def actions(page):
    page.locator(".info.soc").click()
    assert page.evaluate("details") == ["sensor.vehicle_soc"]
    page.locator(".control.climate").click()
    assert page.evaluate("calls") == [["switch", "turn_off", "switch.vehicle_climate"]]
    page.once("dialog", lambda dialog: dialog.dismiss())
    page.locator(".control.lock").click()
    assert page.evaluate("calls.length") == 1
    page.once("dialog", lambda dialog: dialog.accept())
    page.locator(".control.lock").click()
    assert page.evaluate("calls.at(-1)") == ["lock", "unlock", "lock.vehicle_lock"]
    page.evaluate("ha.states[config.lock].state='unlocked'; card.hass=ha")
    assert page.locator(".control.lock .status").inner_text() == "Ulåst"
    print("Sensor events, confirmed actions and live updates passed.")


def settings(page):
    def field(name):
        return page.locator(f'autopulse-editor [data-key="{name}"]')

    def group(name):
        page.locator(f'details[data-section="{name}"] summary').click()

    assert field("design").input_value() == "14"
    assert field("design").locator("option").count() == 20
    group("design")
    field("design").select_option("11")
    assert page.locator(".d11").count() == 1
    page.locator("ha-selector").evaluate("""el=>el.dispatchEvent(new CustomEvent('value-changed',
      {detail:{value:{media_content_id:'media-source://image_upload/test'}}}))""")
    page.wait_for_selector('autopulse-card img[src*="signed"]')
    page.evaluate("card.hass=ha")
    assert page.evaluate("config.image") == "media-source://image_upload/test"
    assert page.evaluate("media") == [
        {"type": "media_source/resolve_media", "media_content_id": "media-source://image_upload/test"}
    ]
    field("image").fill("/local/vehicle.svg")
    group("margins")
    for side, value in zip(["top", "right", "bottom", "left"], [8, 12, 16, 20]):
        field("appearance.margin_" + side).fill(str(value))
    assert page.locator(".outer").evaluate("el=>el.style.padding") == "8px 12px 16px 20px"
    assert page.locator(".frame").evaluate("el=>el.clientWidth") == 448
    group("size")
    field("auto_width").uncheck()
    field("width").fill("400")
    field("scale_x").fill("80")
    assert page.locator(".frame").evaluate("el=>el.clientWidth") == 320
    group("controls")
    field("control").select_option("port")
    field("labels.port").fill("Stik")
    assert page.locator(".control.port .label").inner_text() == "Stik"
    field("hidden.port").check()
    assert page.locator(".control").count() == 11
    group("sensors")
    field("sensor").select_option("pressure")
    field("hidden.pressure").check()
    assert page.locator(".info").count() == 5
    assert page.locator("aside").evaluate("el=>el.scrollWidth<=el.clientWidth")
    print("Editor, images, scaling, margins and hidden fields passed.")


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
    page = browser.new_page(device_scale_factor=2, reduced_motion="reduce")
    page.set_default_timeout(5000)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.route("**/*", serve)
    page.goto("https://dashboard.test/")
    page.add_script_tag(path=ROOT / "dist/autopulse-card.js", type="module")
    page.evaluate(SETUP)
    layouts(page)
    actions(page)
    settings(page)
    assert not errors, errors
    browser.close()
