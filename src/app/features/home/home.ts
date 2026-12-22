import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthSession } from '../../core/auth/auth-session.service';
import { LESSON_LEVELS } from '../grammar/models/lesson.model';
import { activities, roadmap, routine, sayings, tips } from './home-content';

@Component({
  selector: 'app-home',
  imports: [RouterLink],
  templateUrl: './home.html',
  styleUrl: './home.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Home {
  private readonly session = inject(AuthSession);
  readonly name = computed(() => this.session.user()?.username?.trim());
  readonly activities = activities;
  readonly levels = LESSON_LEVELS;
  readonly roadmap = roadmap;
  readonly routine = routine;

  // Use the local calendar date without daylight saving offsets.
  private readonly today = new Date();
  private readonly day =
    Date.UTC(this.today.getFullYear(), this.today.getMonth(), this.today.getDate()) / 86_400_000;
  readonly tip = tips[this.day % tips.length];
  readonly saying = sayings[this.day % sayings.length];
}
