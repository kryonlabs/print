"""Run only in a new private X server. Never submit a printer job."""
import json
import re
import xml.etree.ElementTree as ET
import os
from pathlib import Path
import subprocess as sp
import sys
import tempfile
import time

if __name__ == '__main__' and len(sys.argv) == 1:
    env = os.environ.copy()
    for key in ('DISPLAY', 'WAYLAND_DISPLAY', 'XAUTHORITY', 'DBUS_SESSION_BUS_ADDRESS', 'XDG_RUNTIME_DIR'):
        env.pop(key, None)
    # A short home keeps the export notice on one line, so the fixed control
    # positions below hold however long $TMPDIR is.
    with tempfile.TemporaryDirectory(prefix='kp-', dir='/tmp') as root:
        home = root + '/h'
        os.mkdir(home)
        os.mkdir(root + '/s')
        # No route to the desktop's session or accessibility bus, and no autolaunch.
        env.update(HOME=home, XDG_CONFIG_HOME=home+'/config', XDG_DATA_HOME=home+'/data',
                   HARMONY_DESKTOP_RECOVERY='0', NO_AT_BRIDGE='1',
                   DBUS_SESSION_BUS_ADDRESS='unix:path=' + home + '/no-session-bus')
        sp.run(['xvfb-run', '-a', '-s', '-screen 0 1300x900x24', sys.executable,
                __file__, home], check=True, env=env)
    sys.exit()

home = Path(sys.argv[1])
assert os.environ['HOME'] == str(home) and os.environ['HARMONY_DESKTOP_RECOVERY'] == '0'
draft = home/'data/ziran/kryon-print/draft.json'
draft.parent.mkdir(parents=True)
# Screenshots and proofs sit beside the temporary home and go with it.
shots = home.parent/'s'

def run(*args):
    return sp.check_output(args, text=True, timeout=8).strip()

def exercise():
    for _ in range(80):
        time.sleep(.1)
        assert app.poll() is None, app.returncode
        if 'Kryon Print' in run('xwininfo','-root','-tree'):
            break
    win = run('xdotool','search','--onlyvisible','--name','Kryon Print').splitlines()[0]
    run('xdotool','windowfocus',win)
    def capture(name):
        time.sleep(.5)
        run('import','-window',win,str(shots/(name+'.png')))
    def click(x,y):
        run('xdotool','mousemove','--window',win,str(x),str(y),'mousedown','1')
        time.sleep(.08)
        run('xdotool','mouseup','1')
        time.sleep(.35)
    capture(name)
    assert not list(home.rglob('*.pdf'))
    if name == 'editor':
        click(275, 520)
        assert json.loads(draft.read_text())['booklet']
        click(85, 520)
        click(245, 580)
        click(275, 635)
        click(350, 690)
        state = json.loads(draft.read_text())
        assert (state['paper'], state['landscape'], state['margin']) == ('A5', True, 16)
        click(145, 580)
        click(85, 635)
        click(250, 690)
        click(95,225)
        run('xdotool','type','--delay','60','Example')
        time.sleep(.5)
        assert json.loads(draft.read_text())['pages'][0]['body']=='Example'
        click(65,407)
        assert len(json.loads(draft.read_text())['pages'])==2
        capture('added')
        click(245, 460)
        assert json.loads(draft.read_text())['pages'][1]['body'] == 'Example'
        click(335, 460)
        assert json.loads(draft.read_text())['pages'][0]['body'] == 'Example'
        assert not list(home.rglob('*.pdf'))
    click(945,33)
    capture(name+'-saved')
    pdf, = home.rglob('*.pdf')
    proof = shots/(name+'.pdf')
    proof.write_bytes(pdf.read_bytes())
    pdf.unlink()
    run('pdftoppm','-scale-to','600','-png',str(proof),str(shots/name))
    text = run('pdftotext','-layout',str(proof),'-')
    print(name,repr(text[:300]), flush=True)
    if name=='editor':
        assert 'Example' in text
        click(245,155)  # Previous page clears the export notice
        run('xdotool','windowsize',win,'390','780')
        capture('phone')
        click(280,80)
        capture('phone-preview')
        assert (shots/'phone.png').read_bytes() != (shots/'phone-preview.png').read_bytes()
    else:
        # Verify the physical sheet and the occupied slots in the exported PDF.
        bbox = ET.fromstring(run('pdftotext', '-bbox', str(proof), '-'))
        sheets = bbox.findall('.//{*}page')
        assert len(sheets) == len(expected)
        size = (297, 210) if name == 'booklet' else (148, 105)
        for i, sheet in enumerate(sheets):
            for key, mm in zip(('width', 'height'), size):
                assert abs(float(sheet.get(key)) * 25.4 / 72 - mm) < .1
            offsets = [float(w.get('xMin')) * 25.4 / 72
                       for w in sheet.findall('.//{*}word') if w.text == 'Body']
            positions = [[160.5], [12], [160.5], [12, 160.5]][i] if name == 'booklet' else [12]
            assert len(offsets) == len(positions)
            assert all(abs(x - y) < .5 for x, y in zip(offsets, positions)), offsets
        pages=text.split('\f')
        assert [re.findall('Leaf [0-9]',page) for page in pages]==expected
        for n in range(1,6):
            assert 'Body '+str(n) in text
        if name=='booklet':
            click(844,735)
            capture('back')
            click(1040, 32)
            capture('confirm-only')
            # Close the test process without pressing the submission button.
    assert not list(home.rglob('*.pdf'))

for name in ['editor', 'booklet', 'landscape']:
    if name != 'editor':
        leaves = [dict(heading=f'Leaf {n}', body=f'Body {n}', ruled=n % 2 == 1)
                  for n in range(1, 6)]
        draft.write_text(json.dumps(dict(pages=leaves, paper='A6', landscape=True,
                                         margin=12, booklet=name == 'booklet')))
    expected = ([['Leaf 1'], ['Leaf 2'], ['Leaf 3'], ['Leaf 4', 'Leaf 5']]
                if name == 'booklet' else [[f'Leaf {n}'] for n in range(1, 6)])
    app = sp.Popen(['build/print'])
    try:
        exercise()
    finally:
        app.terminate()
        app.wait(timeout=5)
