import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { Select, SelectOption } from './select';

const longTitle = 'Bài học tiếng Nhật 日本語 '.repeat(10).trim();
@Component({
  imports: [Select, ReactiveFormsModule],
  template: ` <label for="lesson">Lesson</label>
    <app-select
      controlId="lesson"
      [options]="options()"
      [formControl]="control"
      required
      [invalid]="control.invalid && control.touched"
      describedBy="help"
    />
    <p id="help">Choose a lesson</p>
    <app-select
      label="Another lesson"
      [options]="options()"
      [value]="42"
      (valueChange)="selected = $event"
    />`,
})
class Host {
  readonly control = new FormControl<number | null>(null, Validators.required);
  selected: number | null = null;
  readonly options = signal<readonly SelectOption<number | null>[]>([
    { value: null, label: 'Choose' },
    { value: 3, label: 'Hidden answer', disabled: true },
    { value: 42, label: longTitle },
    { value: 7, label: 'Grammar' },
  ]);
}

describe('Select', () => {
  let fixture: ComponentFixture<Host>;
  let host: Host;
  let root: HTMLElement;
  let trigger: HTMLButtonElement;
  let second: HTMLButtonElement;
  function key(key: string) {
    trigger.dispatchEvent(new KeyboardEvent('keydown', { key, cancelable: true }));
    fixture.detectChanges();
  }
  function option(index: number) {
    return root.querySelector<HTMLElement>('#lesson-option-' + index)!;
  }
  beforeEach(() => {
    fixture = TestBed.createComponent(Host);
    host = fixture.componentInstance;
    fixture.detectChanges();
    root = fixture.nativeElement;
    [trigger, second] = Array.from(root.querySelectorAll('button'));
  });
  it('projects complete labels with unique listboxes and emits numbers', () => {
    expect(trigger.textContent.trim()).toBe('Choose');
    expect(second.title).toBe(longTitle);
    expect(second.getAttribute('aria-controls')).not.toBe(trigger.getAttribute('aria-controls'));
    second.click();
    fixture.detectChanges();
    root.querySelectorAll<HTMLElement>('[role=listbox]')[1].querySelectorAll('li')[3].click();
    expect(host.selected).toBe(7);
    expect(host.control.value).toBeNull();
  });
  it('skips disabled options and keeps focus on the labelled trigger', () => {
    key('Enter');
    expect(document.activeElement).toBe(trigger);
    expect(option(1).getAttribute('aria-disabled')).toBe('true');
    option(1).click();
    fixture.detectChanges();
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    key('ArrowDown');
    expect(trigger.getAttribute('aria-activedescendant')).toBe(option(2).id);
    key('End');
    key('ArrowUp');
    key(' ');
    expect(host.control.value).toBe(42);
    expect(trigger.title).toBe(longTitle);
    expect(option(2).getAttribute('aria-selected')).toBe('true');
    expect(host.control.dirty).toBe(true);
    expect(document.activeElement).toBe(trigger);
  });
  it('cancels navigation on Escape and closes on outside pointerdown', () => {
    host.control.setValue(7);
    fixture.detectChanges();
    key(' ');
    key('Home');
    key('Escape');
    expect(host.control.value).toBe(7);
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    trigger.click();
    fixture.detectChanges();
    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    fixture.detectChanges();
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
  });
  it('supports type-ahead and updates options without changing the model', () => {
    key('g');
    key('Enter');
    expect(host.control.value).toBe(7);
    host.options.set([{ value: 7, label: 'Updated' }]);
    fixture.detectChanges();
    expect(trigger.title).toBe('Updated');
    host.options.set([]);
    fixture.detectChanges();
    key('Enter');
    key('Enter');
    expect(trigger.textContent).toContain('No options available');
    expect(host.control.value).toBe(7);
  });
  it('propagates blur, required validation, reset and disabled state', () => {
    expect(trigger.getAttribute('aria-required')).toBe('true');
    expect(trigger.getAttribute('aria-describedby')).toBe('help');
    trigger.click();
    second.focus();
    fixture.detectChanges();
    expect(host.control.touched).toBe(true);
    expect(trigger.getAttribute('aria-invalid')).toBe('true');
    host.control.setValue(42);
    fixture.detectChanges();
    expect(host.control.valid).toBe(true);
    host.control.reset();
    fixture.detectChanges();
    expect(trigger.title).toBe('Choose');
    expect(host.control.pristine).toBe(true);
    host.control.disable();
    fixture.detectChanges();
    expect(trigger.disabled).toBe(true);
    trigger.click();
    fixture.detectChanges();
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
  });
  it('removes listeners if destroyed while open', () => {
    const remove = vi.spyOn(document, 'removeEventListener');
    trigger.click();
    fixture.detectChanges();
    fixture.destroy();
    expect(remove).toHaveBeenCalledWith('pointerdown', expect.any(Function), true);
    remove.mockRestore();
  });
});
