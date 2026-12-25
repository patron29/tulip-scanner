import React from 'react';
import { describe, test, expect, vi, beforeEach, afterEach } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ErrorBoundary from '../components/ErrorBoundary';
import PullToRefresh from '../components/PullToRefresh';
import ScannerScreen from '../components/ScannerScreen';
import { Meter, Sheet, Toast } from '../components/ui';
import { useFocusTrap } from '../hooks/useFocusTrap';
import barcodeScanner from '../services/barcodeScanner';

vi.mock('../services/barcodeScanner', () => ({
  default: { getState: vi.fn(), ensureStarted: vi.fn(), pause: vi.fn(), resume: vi.fn(), destroy: vi.fn() },
}));

let user;
beforeEach(() => {
  user = userEvent.setup();
  vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});
const press = (name) => user.click(screen.getByRole('button', { name }));

describe('Sheet', () => {
  const open = (props) => {
    const onClose = vi.fn();
    const view = render(
      <Sheet titleId="t" onClose={onClose} {...props}>
        <h2 id="t">Title</h2>
        <input aria-label="First" />
      </Sheet>
    );
    return { onClose, ...view };
  };

  test('closes on the button, on Escape and on a press beside it, not on one inside', async () => {
    const { onClose } = open();
    const dialog = screen.getByRole('dialog', { name: 'Title' });
    fireEvent.mouseDown(dialog);
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.mouseDown(dialog.parentElement);
    fireEvent.keyDown(document, { key: 'Escape' });
    await press('Close');
    expect(onClose).toHaveBeenCalledTimes(3);
  });

  test('keeps Tab inside, in both directions', async () => {
    open();
    const [first, last] = [screen.getByLabelText('First'), screen.getByRole('button', { name: 'Close' })];
    expect(first).toHaveFocus();
    await user.tab({ shift: true });
    expect(last).toHaveFocus();
    await user.tab();
    expect(first).toHaveFocus();
    await user.tab();
    expect(last).toHaveFocus();
    await user.tab({ shift: true });
    expect(first).toHaveFocus();
  });

  test('gives the focus back when it closes', () => {
    render(<button type="button">Opener</button>);
    screen.getByRole('button', { name: 'Opener' }).focus();
    const { unmount } = open();
    expect(screen.getByLabelText('First')).toHaveFocus();
    unmount();
    expect(screen.getByRole('button', { name: 'Opener' })).toHaveFocus();
  });

  test('leaves the keys to the dialog on top of it', () => {
    const { onClose } = open({ active: false });
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByLabelText('First')).not.toHaveFocus();
  });
});

test('a trap with nothing to focus holds Tab', () => {
  const Empty = () => <div ref={useFocusTrap()}>Text</div>;
  render(<Empty />);
  expect(fireEvent.keyDown(document, { key: 'Tab' })).toBe(false); // false: the browser does not move on
  expect(fireEvent.keyDown(document, { key: 'a' })).toBe(true);
});

describe('Toast', () => {
  test('goes away after six seconds', () => {
    vi.useFakeTimers();
    const onClose = vi.fn();
    render(<Toast toast={{ text: 'Saved.' }} onClose={onClose} />);
    expect(screen.getByRole('status')).toHaveTextContent('Saved.');
    vi.advanceTimersByTime(5999);
    expect(onClose).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  test('its button acts and closes it', async () => {
    const [run, onClose] = [vi.fn(), vi.fn()];
    render(<Toast toast={{ text: 'Removed.', action: { label: 'Undo', run } }} onClose={onClose} />);
    await press('Undo');
    expect(run).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

test.each([[3, 5, '60%'], [9, 5, '100%'], [0, 0, '0%']])('a meter at %i of %i is %s full', (value, max, width) => {
  render(<Meter value={value} max={max} label="Used" />);
  expect(screen.getByRole('meter', { name: 'Used' }).firstChild).toHaveStyle({ width });
});

describe('PullToRefresh', () => {
  const open = (onRefresh) => {
    render(<PullToRefresh onRefresh={onRefresh}><p>Content</p></PullToRefresh>);
    return screen.getByText('Content').parentElement;
  };
  const pull = (area, distance) => {
    fireEvent.touchStart(area, { touches: [{ clientY: 100 }] });
    const moved = fireEvent.touchMove(area, { touches: [{ clientY: 100 + distance }] });
    return { heldBack: !moved, release: () => fireEvent.touchEnd(area) };
  };

  test('a long pull refreshes once, and pulling meanwhile does nothing', async () => {
    let finish;
    const onRefresh = vi.fn(() => new Promise((resolve) => { finish = resolve; }));
    const area = open(onRefresh);
    const { heldBack, release } = pull(area, 160); // half of it counts, and 80 is enough
    expect(heldBack).toBe(true);
    release();
    expect(await screen.findByRole('status')).toHaveTextContent('Refreshing content');
    pull(area, 200).release();
    expect(onRefresh).toHaveBeenCalledTimes(1);
    await act(async () => finish());
    expect(screen.queryByRole('status')).toBeNull();
  });

  test('a short pull, a push up and a pull further down the page do not refresh', () => {
    const onRefresh = vi.fn();
    const area = open(onRefresh);
    pull(area, 158).release();
    expect(pull(area, -200).heldBack).toBe(false);
    fireEvent.touchCancel(area);
    area.scrollTop = 50;
    const scrolled = pull(area, 300);
    expect(scrolled.heldBack).toBe(false);
    scrolled.release();
    fireEvent.touchMove(area, { touches: [{ clientY: 500 }] }); // no finger was put down
    fireEvent.touchEnd(area);
    expect(onRefresh).not.toHaveBeenCalled();
  });

  test('a refresh that fails lets go of the screen', async () => {
    const area = open(vi.fn(async () => { throw new Error('offline'); }));
    pull(area, 300).release();
    await waitFor(() => expect(screen.queryByRole('status')).toBeNull());
    expect(screen.getByText('Content')).toBeInTheDocument();
  });
});

describe('ErrorBoundary', () => {
  const CHUNK = 'Failed to fetch dynamically imported module: /assets/a.js';
  const Bomb = ({ message }) => { throw new Error(message); };
  let location;
  beforeEach(() => {
    sessionStorage.clear();
    location = { reload: vi.fn(), href: '/somewhere' };
    vi.stubGlobal('location', location);
  });
  const open = (message) => render(<ErrorBoundary><Bomb message={message} /></ErrorBoundary>);

  test('after a deploy it reloads once by itself, and not again', () => {
    open(CHUNK);
    expect(location.reload).toHaveBeenCalledTimes(1);
    open(CHUNK);
    expect(location.reload).toHaveBeenCalledTimes(1);
  });

  test('does not reload by itself when it cannot remember that it did', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('blocked'); });
    open(CHUNK);
    expect(location.reload).not.toHaveBeenCalled();
    expect(screen.getByRole('heading', { name: 'Connection problem' })).toBeInTheDocument();
  });

  test('an ordinary error waits for the person', async () => {
    open('boom');
    expect(location.reload).not.toHaveBeenCalled();
    await press('Go to home');
    expect(location.href).toBe('/');
    await press('Try Again');
    expect(location.reload).toHaveBeenCalledTimes(1);
  });

  test('visitors do not see the technical details', () => {
    vi.stubEnv('DEV', false);
    open('secret detail');
    expect(screen.queryByText(/secret detail/)).toBeNull();
  });
});

describe('ScannerScreen', () => {
  let found;
  beforeEach(() => {
    vi.clearAllMocks();
    barcodeScanner.getState.mockReturnValue('SCANNING');
    barcodeScanner.destroy.mockResolvedValue();
    barcodeScanner.ensureStarted.mockImplementation(async (_id, onFound) => { found = onFound; });
  });
  const open = async (props) => {
    const handlers = { setCurrentScreen: vi.fn(), onBarcodeDetected: vi.fn(), onClearScanError: vi.fn() };
    const element = (more) => <ScannerScreen isScanning={false} {...handlers} {...props} {...more} />;
    const view = render(element());
    await waitFor(() => expect(screen.queryByText('Initializing camera…')).toBeNull());
    return { ...handlers, change: (more) => view.rerender(element(more)), ...view };
  };
  const type = async (barcode) => {
    await user.type(screen.getByLabelText('Type the barcode'), barcode);
    await press('Look up');
  };

  test.each([
    [new DOMException('x', 'NotAllowedError'), /permission denied/],
    [new DOMException('x', 'NotFoundError'), /No camera found/],
    [new DOMException('x', 'NotReadableError'), /already in use/],
    [new Error('x'), /Unable to access camera/],
  ])('explains %s, and can try again', async (error, message) => {
    barcodeScanner.ensureStarted.mockRejectedValueOnce(error);
    await open();
    expect(screen.getByRole('alert')).toHaveTextContent(message);
    await press('Try Again');
    expect(await screen.findByText('Position barcode within frame')).toBeInTheDocument();
  });

  test('a camera that sees the same barcode many times reports it once', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const onBarcodeDetected = vi.fn();
    render(<ScannerScreen setCurrentScreen={vi.fn()} isScanning={false} onBarcodeDetected={onBarcodeDetected} />);
    await act(async () => {});
    found('');
    found('11111111');
    found('11111111');
    found('22222222'); // too soon after the first
    expect(onBarcodeDetected.mock.calls).toEqual([['11111111']]);
    vi.advanceTimersByTime(2000);
    found('11111111');
    found('22222222');
    expect(onBarcodeDetected.mock.calls).toEqual([['11111111'], ['22222222']]);
  });

  test('leaves the camera before going home', async () => {
    const { setCurrentScreen } = await open();
    await press('Close scanner');
    expect(barcodeScanner.destroy).toHaveBeenCalledTimes(1);
    expect(setCurrentScreen).toHaveBeenCalledWith('home');
  });

  test('a camera that does not close cleanly does not break leaving', async () => {
    const { unmount } = await open();
    barcodeScanner.destroy.mockRejectedValueOnce(new Error('stuck'));
    unmount();
    await waitFor(() => expect(console.error).toHaveBeenCalledWith('Error destroying scanner:', expect.any(Error)));
  });

  test('the camera waits while a barcode is typed, and the same one can be sent again', async () => {
    const { onBarcodeDetected } = await open();
    await press('Type the barcode');
    expect(barcodeScanner.pause).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Look up' })).toBeDisabled();
    fireEvent.submit(screen.getByLabelText('Type the barcode').closest('form'));
    expect(onBarcodeDetected).not.toHaveBeenCalled();
    await type(' 12345678');
    await press('Look up');
    expect(onBarcodeDetected.mock.calls).toEqual([['12345678'], ['12345678']]);

    barcodeScanner.getState.mockReturnValue('PAUSED');
    await press('Use the camera');
    expect(barcodeScanner.resume).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Position barcode within frame')).toBeInTheDocument();
  });

  test('going back to a camera that has stopped starts it again', async () => {
    await open();
    await press('Type the barcode');
    barcodeScanner.getState.mockReturnValue('STOPPED');
    await press('Use the camera');
    expect(barcodeScanner.ensureStarted).toHaveBeenCalledTimes(2);
  });

  test('after a failed lookup the same barcode can be scanned again', async () => {
    const { change, onBarcodeDetected, onClearScanError } = await open();
    act(() => found('12345678'));
    change({ scanError: 'Product not found' });
    expect(screen.getByRole('status')).toHaveTextContent('Scan failed: Product not found');
    await press('Scan Again');
    expect(onClearScanError).toHaveBeenCalledTimes(1);
    act(() => found('12345678'));
    expect(onBarcodeDetected).toHaveBeenCalledTimes(2);
  });

  test('says aloud what it is doing', async () => {
    const { change } = await open();
    expect(screen.getByRole('status')).toHaveTextContent('Camera ready');
    change({ isScanning: true });
    expect(screen.getByRole('status')).toHaveTextContent('Processing barcode');
  });

  test('works without handlers for errors, and falls back to the demo scan', async () => {
    const simulateScan = vi.fn();
    await open({ onBarcodeDetected: undefined, onClearScanError: undefined, simulateScan, scanError: 'Nope' });
    found('12345678');
    expect(simulateScan).toHaveBeenCalledTimes(1);
    await press('Scan Again');
    await waitFor(() => expect(barcodeScanner.ensureStarted).toHaveBeenCalledTimes(2));
    await press('Type the barcode');
    expect(screen.getByRole('alert')).toHaveTextContent('Nope');
  });
});
