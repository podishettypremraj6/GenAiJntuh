import { Routes } from '@angular/router';
import { SyllabusHomeComponent } from './components/syllabus-home/syllabus-home.component';
import { SubjectChatPageComponent } from './components/subject-chat-page/subject-chat-page.component';

export const routes: Routes = [
  { path: '', component: SyllabusHomeComponent },
  { path: 'chat/:subjectCode', component: SubjectChatPageComponent },
  { path: 'chat/:subjectCode/unit/:unitCode', component: SubjectChatPageComponent },
  { path: '**', redirectTo: '' }
];