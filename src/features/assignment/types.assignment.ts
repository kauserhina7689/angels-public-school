export interface AssignmentGroup {
  _id: string;
  date: Date;
  class_id: string;
  class_name: string;
  session: string;
  subjects: { name: string; _id: string }[];
  assignments: {
    subject: string;
    title: string;
    description: string;
    file: { image_url: string; image_public_id: string };
  }[];
}
