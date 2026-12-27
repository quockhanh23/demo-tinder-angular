import {Injectable} from '@angular/core';
import {HttpClient} from "@angular/common/http";
import {Observable} from "rxjs";
import {Image} from "../models/image";
import {PageImpl} from "../models/page-impl";
import {environment} from "../../environments/environment";
import {fetchAll} from "../common/utils";

const API_URL = environment.apiUrl + '/images';
const PAGE_SIZE = 100; // tối đa backend cho phép mỗi trang

@Injectable({
  providedIn: 'root'
})
export class ImageService {

  constructor(private http: HttpClient) {
  }

  // Upload file lên imgbb, trả về link ảnh
  upload(file: File): Observable<string> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post(`${API_URL}/uploadImageToImgbb`, formData, {responseType: 'text'});
  }

  // ===== Album ảnh
  list(idUser: number): Observable<Image[]> {
    return fetchAll(page => this.http.get<PageImpl<Image>>(`${API_URL}/getAllImage`, {params: {idUser, page, size: PAGE_SIZE}}));
  }

  add(idUser: number, imageUrl: string): Observable<Image> {
    return this.http.post<Image>(`${API_URL}/addNewImage`, {idUser, imageUrl});
  }

  delete(idImage: number): Observable<void> {
    return this.http.delete<void>(`${API_URL}/sortDeleteImage`, {params: {idImage}});
  }
}
