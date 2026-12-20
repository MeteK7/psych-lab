import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';

import { App } from './app';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
  });

  it('renders the main navigation and a main landmark', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const links = Array.from(root.querySelectorAll('nav a')).map((a) => a.textContent?.trim());
    expect(links).toEqual(['Home', 'My experiment', 'My records']);
    expect(root.querySelector('footer')?.textContent).toContain('your data stays on this computer');
    expect(root.querySelector('main#main')).not.toBeNull();
  });

  async function badge(environment: 'development' | 'production' | null): Promise<string | null> {
    const fixture = TestBed.createComponent(App);
    const req = TestBed.inject(HttpTestingController).expectOne('/api/health');
    if (environment) req.flush({ status: 'ok', database: 'ok', environment });
    else req.flush('down', { status: 503, statusText: 'Unavailable' });
    await fixture.whenStable();
    const element = (fixture.nativeElement as HTMLElement).querySelector('.env-badge');
    return element?.textContent?.trim() ?? null;
  }

  it('marks the development build on every page', async () => {
    expect(await badge('development')).toBe('Development');
  });

  it('shows no badge in production or when the server is down', async () => {
    expect(await badge('production')).toBeNull();
    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();
    expect(await badge(null)).toBeNull();
  });

  it('in a booth, shows the support line and hides the experiment and records', async () => {
    const fixture = TestBed.createComponent(App);
    TestBed.inject(HttpTestingController)
      .expectOne('/api/health')
      .flush({
        status: 'ok',
        database: 'ok',
        environment: 'production',
        profile: 'booth',
        booth: { support_line: 'Support line: 000', idle_seconds: 180, exercises: [] },
      });
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    expect(Array.from(root.querySelectorAll('nav a')).map((a) => a.textContent?.trim())).toEqual(['Home']);
    expect(root.querySelector('.support-line')?.textContent).toBe('Support line: 000');
    // The idle reset loads on demand, in the booth only.
    for (let i = 0; i < 20 && !root.querySelector('app-idle-reset'); i++) {
      await new Promise((resolve) => setTimeout(resolve, 10));
      await fixture.whenStable();
    }
    expect(root.querySelector('app-idle-reset')).not.toBeNull();
  });
});


describe('App page width', () => {
  @Component({ template: '' })
  class Blank {}

  it('gives the area pages the wide column, and every other page the usual one', async () => {
    TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideRouter([
          { path: '', component: Blank },
          { path: 'areas/:id', component: Blank, data: { wide: true } },
        ]),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    const fixture = TestBed.createComponent(App);
    const root = fixture.nativeElement as HTMLElement;
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/areas/cognitive-shifts');
    await fixture.whenStable();
    expect(root.querySelector('main')?.classList.contains('wide')).toBe(true);
    expect(root.querySelector('footer')?.classList.contains('wide')).toBe(true);
    await router.navigateByUrl('/');
    await fixture.whenStable();
    expect(root.querySelector('main')?.classList.contains('wide')).toBe(false);
  });
});

describe('App footer', () => {
  @Component({ template: '' })
  class Blank {}

  it('says what happens to the words on a page that sends them, and the usual line everywhere else', async () => {
    TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideRouter([
          { path: '', component: Blank },
          { path: 'lab/cs3-voice', component: Blank, data: { footer: 'On this page, what you write is sent to Google’s Gemini so it can reply.' } },
        ]),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    const fixture = TestBed.createComponent(App);
    const root = fixture.nativeElement as HTMLElement;
    const router = TestBed.inject(Router);
    const footer = () => root.querySelector('footer')?.textContent?.replace(/\s+/g, ' ').trim();
    await router.navigateByUrl('/lab/cs3-voice');
    await fixture.whenStable();
    expect(footer()).toBe('On this page, what you write is sent to Google’s Gemini so it can reply. · About');
    await router.navigateByUrl('/');
    await fixture.whenStable();
    expect(footer()).toBe('Local prototype · your data stays on this computer · About');
  });

  it('gives the pages whose words go to Gemini a note about it', async () => {
    const { routes } = await import('./app.routes');
    const voice = routes.find((r) => r.path === 'lab/cs3-voice')!;
    expect(voice.data?.['footer']).toBe('On this page, what you write is sent to Google’s Gemini so it can reply. This app doesn’t keep it. Google keeps it for a limited time to check for misuse, and doesn’t use it to train its models.');
    expect(routes.filter((r) => r.data?.['footer']).map((r) => r.path)).toEqual(['lab/cs3-voice', 'lab/guide']);
    expect(routes.find((r) => r.path === 'lab/guide')!.data?.['footer']).toContain('sent to Google’s Gemini');
  });
});
