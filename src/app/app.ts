import { Component, inject } from '@angular/core';
import { ThemeService } from './core/theme.service';
import { Maze } from './maze/maze';

@Component({
  selector: 'app-root',
  imports: [Maze],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  constructor() {
    inject(ThemeService);
  }
}
