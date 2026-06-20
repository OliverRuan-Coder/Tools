import { Component } from '@angular/core';
import { EditorComponent } from './features/editor/editor.component';
import { ToolbarComponent } from './features/toolbar/toolbar.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [EditorComponent, ToolbarComponent],
  template: `
    <div class="app-layout">
      <app-toolbar></app-toolbar>
      <div class="app-body">
        <app-editor></app-editor>
      </div>
    </div>
  `,
  styles: [`
    .app-layout {
      display: flex;
      flex-direction: column;
      height: 100vh;
      background: #f0f2f5;
    }
    .app-body {
      flex: 1;
      overflow-y: auto;
      padding: 24px 0;
    }
  `],
})
export class AppComponent {}
