import mongoose, { Types } from "mongoose";
import bcrypt from "bcryptjs";

// Models
import { Session } from "../src/server/DB/models/session";
import { ClassModel } from "../src/server/DB/models/Class";
import { StudentModel } from "../src/server/DB/models/student";
import { MarksModel } from "../src/server/DB/models/marks";
import { AttendanceModel } from "../src/server/DB/models/attendance";
import { HolidayModel } from "../src/server/DB/models/holiday";
import { AssignmentModel } from "../src/server/DB/models/assignment";
import { AnnounementsModel } from "../src/server/DB/models/announcements";
import { UserModel } from "../src/server/DB/models/User";
import { FeeStructureModel } from "../src/server/DB/models/FeeStructure";
import { FeePaymentModel } from "../src/server/DB/models/FeePayment";
import { StudentFeeCustomizationModel } from "../src/server/DB/models/StudentFeeCustomization";
import { examMaxMarks, getISTMiddayDate } from "../src/lib/utils";

// Connect to MongoDB
async function connectDB() {
  const uri = process.env.MONGO_URI;
  if (!uri) {
    throw new Error("MONGO_URI is missing in environment variables.");
  }
  await mongoose.connect(uri);
  console.log("Connected to MongoDB successfully!");
}

const BLOOD_GROUPS = ["A+", "A−", "B+", "B−", "AB+", "AB−", "O+", "O−"] as const;

// Curated avatar pictures for students
const STUDENT_AVATARS = [
  "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=400&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=400&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1501196354995-cbb51c65aaea?w=400&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=400&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=400&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=400&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1488426862026-3ee34a7d66df?w=400&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=400&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=400&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=400&auto=format&fit=crop&q=80",
];

// Student templates per class (71 students total)
const STUDENT_POOL = [
  // Class 8A (12 students)
  {
    class_name: "Class 8A",
    students: [
      { name: "Aarav Sharma", fatherName: "Rajesh Sharma", motherName: "Sunita Sharma", address: "14/B Gandhi Nagar, New Delhi", mobile: 9810010001, dob: "2012-05-14", bg: "B+" },
      { name: "Diya Patel", fatherName: "Bhavesh Patel", motherName: "Meena Patel", address: "88 Nehru Enclave, New Delhi", mobile: 9810010002, dob: "2012-08-22", bg: "O+" },
      { name: "Rohan Verma", fatherName: "Ashok Verma", motherName: "Kavita Verma", address: "102 Model Town, New Delhi", mobile: 9810010003, dob: "2012-03-10", bg: "A+" },
      { name: "Ananya Iyer", fatherName: "Suresh Iyer", motherName: "Lakshmi Iyer", address: "45 Mayur Vihar Phase 1, Delhi", mobile: 9810010004, dob: "2012-11-05", bg: "AB+" },
      { name: "Ishaan Gupta", fatherName: "Manoj Gupta", motherName: "Pooja Gupta", address: "78 Rohini Sector 9, Delhi", mobile: 9810010005, dob: "2012-07-19", bg: "O+" },
      { name: "Priya Nair", fatherName: "Venkatesh Nair", motherName: "Sujata Nair", address: "12 Dwarka Sector 6, Delhi", mobile: 9810010006, dob: "2012-01-30", bg: "A−" },
      { name: "Kabir Khan", fatherName: "Tariq Khan", motherName: "Shabana Khan", address: "55 Zakir Nagar, New Delhi", mobile: 9810010007, dob: "2012-09-12", bg: "B+" },
      { name: "Sneha Reddy", fatherName: "Anand Reddy", motherName: "Padma Reddy", address: "67 Saket Block C, New Delhi", mobile: 9810010008, dob: "2012-04-25", bg: "O−" },
      { name: "Aditya Joshi", fatherName: "Deepak Joshi", motherName: "Radha Joshi", address: "23 Janakpuri B-Block, Delhi", mobile: 9810010009, dob: "2012-06-18", bg: "AB−" },
      { name: "Tanvi Saxena", fatherName: "Vipin Saxena", motherName: "Neelam Saxena", address: "91 Lajpat Nagar 4, New Delhi", mobile: 9810010010, dob: "2012-10-08", bg: "A+" },
      { name: "Yash Mehta", fatherName: "Pradeep Mehta", motherName: "Anita Mehta", address: "34 Karol Bagh, New Delhi", mobile: 9810010011, dob: "2012-02-14", bg: "B−" },
      { name: "Riya Sen", fatherName: "Subhash Sen", motherName: "Moushumi Sen", address: "19 Chittaranjan Park, New Delhi", mobile: 9810010012, dob: "2012-12-01", bg: "O+" },
    ],
  },
  // Class 8B (10 students)
  {
    class_name: "Class 8B",
    students: [
      { name: "Arjun Malhotra", fatherName: "Vikram Malhotra", motherName: "Simran Malhotra", address: "11 Vasant Vihar, New Delhi", mobile: 9810010013, dob: "2012-04-11", bg: "A+" },
      { name: "Kavya Singhania", fatherName: "Rakesh Singhania", motherName: "Geeta Singhania", address: "44 Punjabi Bagh, New Delhi", mobile: 9810010014, dob: "2012-09-28", bg: "B+" },
      { name: "Devansh Rastogi", fatherName: "Sanjay Rastogi", motherName: "Alka Rastogi", address: "62 Pitampura, New Delhi", mobile: 9810010015, dob: "2012-01-15", bg: "O+" },
      { name: "Meera Deshmukh", fatherName: "Nitin Deshmukh", motherName: "Asha Deshmukh", address: "81 Hauz Khas, New Delhi", mobile: 9810010016, dob: "2012-06-03", bg: "AB+" },
      { name: "Vihaan Chawla", fatherName: "Kunal Chawla", motherName: "Bhavna Chawla", address: "29 Defence Colony, New Delhi", mobile: 9810010017, dob: "2012-11-20", bg: "O−" },
      { name: "Anika Banerjee", fatherName: "Amit Banerjee", motherName: "Rupa Banerjee", address: "16 East of Kailash, New Delhi", mobile: 9810010018, dob: "2012-07-07", bg: "A−" },
      { name: "Samar Pratap Singh", fatherName: "Ranvijay Singh", motherName: "Kiran Singh", address: "53 Paschim Vihar, New Delhi", mobile: 9810010019, dob: "2012-03-29", bg: "B+" },
      { name: "Zoya Siddiqui", fatherName: "Feroz Siddiqui", motherName: "Nazia Siddiqui", address: "73 Jamia Nagar, New Delhi", mobile: 9810010020, dob: "2012-10-14", bg: "AB−" },
      { name: "Manish Tiwari", fatherName: "Hariom Tiwari", motherName: "Saroj Tiwari", address: "38 Shahdara, Delhi", mobile: 9810010021, dob: "2012-08-05", bg: "O+" },
      { name: "Sanya Kapoor", fatherName: "Gaurav Kapoor", motherName: "Ritu Kapoor", address: "90 Greater Kailash 1, New Delhi", mobile: 9810010022, dob: "2012-02-27", bg: "B−" },
    ],
  },
  // Class 9A (12 students)
  {
    class_name: "Class 9A",
    students: [
      { name: "Ayush Khurana", fatherName: "Sumeet Khurana", motherName: "Poonam Khurana", address: "15 Ashok Vihar Phase 2, Delhi", mobile: 9810010023, dob: "2011-04-18", bg: "O+" },
      { name: "Bhavya Agarwal", fatherName: "Navin Agarwal", motherName: "Shilpa Agarwal", address: "72 Civil Lines, Delhi", mobile: 9810010024, dob: "2011-07-25", bg: "A+" },
      { name: "Chetan Mishra", fatherName: "Bipin Mishra", motherName: "Sudha Mishra", address: "31 Preet Vihar, Delhi", mobile: 9810010025, dob: "2011-01-09", bg: "B+" },
      { name: "Divya Nambiar", fatherName: "Prakash Nambiar", motherName: "Geetha Nambiar", address: "95 Safdarjung Enclave, New Delhi", mobile: 9810010026, dob: "2011-10-31", bg: "AB+" },
      { name: "Farhan Qureshi", fatherName: "Salim Qureshi", motherName: "Parveen Qureshi", address: "18 Daryaganj, Delhi", mobile: 9810010027, dob: "2011-05-12", bg: "O−" },
      { name: "Gauri Bhatnagar", fatherName: "Hemant Bhatnagar", motherName: "Smita Bhatnagar", address: "40 Alaknanda, New Delhi", mobile: 9810010028, dob: "2011-12-20", bg: "A−" },
      { name: "Harshavardhan Rao", fatherName: "Keshava Rao", motherName: "Sumathi Rao", address: "84 Green Park, New Delhi", mobile: 9810010029, dob: "2011-03-04", bg: "B−" },
      { name: "Ishita Mukherjee", fatherName: "Debashis Mukherjee", motherName: "Maitreyi Mukherjee", address: "27 Vasundhara Enclave, Delhi", mobile: 9810010030, dob: "2011-08-16", bg: "O+" },
      { name: "Jayant Solanki", fatherName: "Surendra Solanki", motherName: "Manju Solanki", address: "66 Naraina Vihar, New Delhi", mobile: 9810010031, dob: "2011-02-22", bg: "AB−" },
      { name: "Kritika Rawat", fatherName: "Dharmendra Rawat", motherName: "Kamla Rawat", address: "51 Shalimar Bagh, Delhi", mobile: 9810010032, dob: "2011-11-09", bg: "A+" },
      { name: "Lakshya Grover", fatherName: "Mohit Grover", motherName: "Vandana Grover", address: "13 Rajouri Garden, New Delhi", mobile: 9810010033, dob: "2011-06-30", bg: "B+" },
      { name: "Nandini Tripathi", fatherName: "Awadhesh Tripathi", motherName: "Usha Tripathi", address: "98 Karkardooma, Delhi", mobile: 9810010034, dob: "2011-09-03", bg: "O+" },
    ],
  },
  // Class 9B (10 students)
  {
    class_name: "Class 9B",
    students: [
      { name: "Nikhil Aggarwal", fatherName: "Sunil Aggarwal", motherName: "Anu Aggarwal", address: "22 Gujranwala Town, Delhi", mobile: 9810010035, dob: "2011-05-08", bg: "B+" },
      { name: "Palak Gambhir", fatherName: "Jitender Gambhir", motherName: "Monika Gambhir", address: "77 Vikaspuri, New Delhi", mobile: 9810010036, dob: "2011-09-17", bg: "A+" },
      { name: "Pranav Pillai", fatherName: "Gopinath Pillai", motherName: "Lalitha Pillai", address: "36 Andrews Ganj, New Delhi", mobile: 9810010037, dob: "2011-02-19", bg: "O+" },
      { name: "Rachit Goyal", fatherName: "Pawan Goyal", motherName: "Rashmi Goyal", address: "60 Kamla Nagar, Delhi", mobile: 9810010038, dob: "2011-10-04", bg: "AB+" },
      { name: "Sara Fatima", fatherName: "Irfan Ahmad", motherName: "Zeenat Fatima", address: "49 Abul Fazal Enclave, New Delhi", mobile: 9810010039, dob: "2011-06-14", bg: "O−" },
      { name: "Shaurya Mathur", fatherName: "Rohit Mathur", motherName: "Deepti Mathur", address: "85 IP Extension, Delhi", mobile: 9810010040, dob: "2011-12-28", bg: "A−" },
      { name: "Tanisha Paul", fatherName: "Soumitra Paul", motherName: "Tanushree Paul", address: "17 Kalkaji, New Delhi", mobile: 9810010041, dob: "2011-03-23", bg: "B−" },
      { name: "Utkarsh Chauhan", fatherName: "Virendra Chauhan", motherName: "Savita Chauhan", address: "93 Tagore Garden, New Delhi", mobile: 9810010042, dob: "2011-08-11", bg: "AB−" },
      { name: "Vaishnavi Das", fatherName: "Pranab Das", motherName: "Jharna Das", address: "42 Chittaranjan Park, New Delhi", mobile: 9810010043, dob: "2011-01-27", bg: "O+" },
      { name: "Zaid Ali", fatherName: "Waseem Ali", motherName: "Ghazala Ali", address: "68 Batla House, New Delhi", mobile: 9810010044, dob: "2011-07-02", bg: "B+" },
    ],
  },
  // Class 10A (15 students)
  {
    class_name: "Class 10A",
    students: [
      { name: "Aman Deep Singh", fatherName: "Harpreet Singh", motherName: "Jaswinder Kaur", address: "10 Tilak Nagar, New Delhi", mobile: 9810010045, dob: "2010-03-15", bg: "O+" },
      { name: "Anushka Sen Gupta", fatherName: "Anirban Sen", motherName: "Paramita Sen", address: "54 CR Park, New Delhi", mobile: 9810010046, dob: "2010-08-20", bg: "A+" },
      { name: "Aryan Vashist", fatherName: "Prashant Vashist", motherName: "Archana Vashist", address: "83 Prashant Vihar, Delhi", mobile: 9810010047, dob: "2010-01-11", bg: "B+" },
      { name: "Chirag Singhal", fatherName: "Vinod Singhal", motherName: "Madhu Singhal", address: "26 Anand Vihar, Delhi", mobile: 9810010048, dob: "2010-11-29", bg: "AB+" },
      { name: "Disha Kashyap", fatherName: "Sanjay Kashyap", motherName: "Anita Kashyap", address: "71 Sarita Vihar, New Delhi", mobile: 9810010049, dob: "2010-06-04", bg: "O−" },
      { name: "Gautam Gambhir", fatherName: "Deepak Gambhir", motherName: "Seema Gambhir", address: "39 West Patel Nagar, New Delhi", mobile: 9810010050, dob: "2010-09-14", bg: "A−" },
      { name: "Harleen Kaur", fatherName: "Gurmeet Singh", motherName: "Manjit Kaur", address: "92 Ramesh Nagar, New Delhi", mobile: 9810010051, dob: "2010-04-22", bg: "B−" },
      { name: "Irfan Habib", fatherName: "Mukhtar Habib", motherName: "Razia Habib", address: "14 Okhla Vihar, New Delhi", mobile: 9810010052, dob: "2010-12-07", bg: "AB−" },
      { name: "Janhavi Kulkarni", fatherName: "Milind Kulkarni", motherName: "Supriya Kulkarni", address: "63 Malviya Nagar, New Delhi", mobile: 9810010053, dob: "2010-02-18", bg: "O+" },
      { name: "Kartik Bhardwaj", fatherName: "Sudhir Bhardwaj", motherName: "Rekha Bhardwaj", address: "47 Saraswati Vihar, Delhi", mobile: 9810010054, dob: "2010-07-30", bg: "A+" },
      { name: "Lavanya Namboodiri", fatherName: "Madhavan Namboodiri", motherName: "Devaki Namboodiri", address: "86 Munirka Enclave, New Delhi", mobile: 9810010055, dob: "2010-10-12", bg: "B+" },
      { name: "Manan Suri", fatherName: "Raman Suri", motherName: "Priyanka Suri", address: "33 Punjabi Bagh West, New Delhi", mobile: 9810010056, dob: "2010-05-27", bg: "AB+" },
      { name: "Navya Choudhary", fatherName: "Devendra Choudhary", motherName: "Mamta Choudhary", address: "79 Uttam Nagar, New Delhi", mobile: 9810010057, dob: "2010-01-05", bg: "O+" },
      { name: "Omkar Patwardhan", fatherName: "Suhas Patwardhan", motherName: "Vaishali Patwardhan", address: "21 Gulmohar Park, New Delhi", mobile: 9810010058, dob: "2010-09-01", bg: "A+" },
      { name: "Pari Rastogi", fatherName: "Vivek Rastogi", motherName: "Meenakshi Rastogi", address: "58 Surya Nagar, Delhi", mobile: 9810010059, dob: "2010-03-24", bg: "B+" },
    ],
  },
  // Class 10B (12 students)
  {
    class_name: "Class 10B",
    students: [
      { name: "Prateek Saxena", fatherName: "Alok Saxena", motherName: "Renu Saxena", address: "19 Dilshad Garden, Delhi", mobile: 9810010060, dob: "2010-04-09", bg: "O+" },
      { name: "Rhea Chidambaram", fatherName: "Ramesh Chidambaram", motherName: "Sudha Chidambaram", address: "65 Nizamuddin East, New Delhi", mobile: 9810010061, dob: "2010-11-15", bg: "A+" },
      { name: "Siddharth Gautam", fatherName: "Rajendra Gautam", motherName: "Urmila Gautam", address: "37 Kalyan Vihar, Delhi", mobile: 9810010062, dob: "2010-02-03", bg: "B+" },
      { name: "Tarun Bajaj", fatherName: "Pankaj Bajaj", motherName: "Sunaina Bajaj", address: "82 Rajendra Place, New Delhi", mobile: 9810010063, dob: "2010-07-21", bg: "AB+" },
      { name: "Urvi Srivastava", fatherName: "Ajay Srivastava", motherName: "Shashi Srivastava", address: "46 Vivek Vihar, Delhi", mobile: 9810010064, dob: "2010-12-19", bg: "O−" },
      { name: "Varun Subramaniam", fatherName: "Krishnan Subramaniam", motherName: "Latha Subramaniam", address: "97 Jangpura Extension, New Delhi", mobile: 9810010065, dob: "2010-05-31", bg: "A−" },
      { name: "Vidhi Khandelwal", fatherName: "Girish Khandelwal", motherName: "Sangeeta Khandelwal", address: "24 Gujranwala Town, Delhi", mobile: 9810010066, dob: "2010-10-08", bg: "B−" },
      { name: "Waqar Younis", fatherName: "Younis Khan", motherName: "Shahida Begum", address: "61 Chandni Chowk, Delhi", mobile: 9810010067, dob: "2010-01-29", bg: "AB−" },
      { name: "Yashika Tyagi", fatherName: "Brijesh Tyagi", motherName: "Kamlesh Tyagi", address: "35 Mayur Vihar Phase 3, Delhi", mobile: 9810010068, dob: "2010-08-14", bg: "O+" },
      { name: "Zubair Hashmi", fatherName: "Akhtar Hashmi", motherName: "Rukhsana Hashmi", address: "89 Nizamuddin West, New Delhi", mobile: 9810010069, dob: "2010-06-17", bg: "A+" },
      { name: "Akash Deep", fatherName: "Surinder Pal", motherName: "Gurpreet Kaur", address: "16 Tagore Garden, New Delhi", mobile: 9810010070, dob: "2010-03-08", bg: "B+" },
      { name: "Bhavna Negi", fatherName: "Devender Negi", motherName: "Tara Negi", address: "74 Vasundhara, Ghaziabad", mobile: 9810010071, dob: "2010-09-26", bg: "O+" },
    ],
  },
];

// Curated Curriculums for classes
const CLASS_DEFINITIONS = [
  {
    class_name: "Class 8A",
    subjects: ["Mathematics", "General Science", "English Literature", "Hindi Vyakaran", "Social Science"],
  },
  {
    class_name: "Class 8B",
    subjects: ["Mathematics", "General Science", "English Literature", "Hindi Vyakaran", "Social Science"],
  },
  {
    class_name: "Class 9A",
    subjects: ["Mathematics", "Physics", "Chemistry", "Biology", "English Literature", "Hindi", "History & Civics", "Geography"],
  },
  {
    class_name: "Class 9B",
    subjects: ["Mathematics", "Physics", "Chemistry", "Biology", "English Literature", "Hindi", "History & Civics", "Geography"],
  },
  {
    class_name: "Class 10A",
    subjects: ["Mathematics", "Physics", "Chemistry", "Biology", "English Literature", "Hindi", "Social Science", "Computer Applications"],
  },
  {
    class_name: "Class 10B",
    subjects: ["Mathematics", "Physics", "Chemistry", "Biology", "English Literature", "Hindi", "Social Science", "Computer Applications"],
  },
];

async function seed() {
  await connectDB();
  console.log("\n================ STARTING DATABASE SEEDING ================");

  // This is intentionally an upsert: reseeding keeps the staff login usable
  // without duplicating the bootstrap administrator.
  await UserModel.findOneAndUpdate(
    { mobileNumber: 1234567890 },
    {
      $set: {
        name: "School Administrator",
        role: "admin",
        isActive: true,
        passwordHash: await bcrypt.hash("Password@123", 12),
      },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  // 1. CLEAR COLLECTIONS
  console.log("\n1. Cleaning up existing test collections...");
  await MarksModel.deleteMany({});
  await AttendanceModel.deleteMany({});
  await AssignmentModel.deleteMany({});
  await HolidayModel.deleteMany({});
  await StudentModel.deleteMany({});
  await ClassModel.deleteMany({});
  await Session.deleteMany({});
  await AnnounementsModel.deleteMany({});
  await FeeStructureModel.deleteMany({});
  await FeePaymentModel.deleteMany({});
  await StudentFeeCustomizationModel.deleteMany({});
  console.log("   ✓ Cleaned all collections.");

  // 2. SEED SESSIONS
  console.log("\n2. Creating Academic Sessions...");
  const sessionPrev = await Session.create({
    name: "2024-25",
    startDate: new Date("2024-04-01T00:00:00.000Z"),
    endDate: new Date("2025-03-31T23:59:59.000Z"),
  });

  const sessionActive = await Session.create({
    name: "2025-26",
    startDate: new Date("2025-04-01T00:00:00.000Z"),
    endDate: new Date("2026-03-31T23:59:59.000Z"),
  });

  const sessionNext = await Session.create({
    name: "2026-27",
    startDate: new Date("2026-04-01T00:00:00.000Z"),
    endDate: new Date("2027-03-31T23:59:59.000Z"),
  });

  const activeSessionId = sessionActive._id as Types.ObjectId;
  console.log(`   ✓ Created 3 Sessions. Active Session: 2025-26 (${activeSessionId})`);

  // 3. SEED CLASSES
  console.log("\n3. Creating Classes & Subject Curriculums for 2025-26...");
  const createdClassesMap = new Map<string, any>();

  for (const def of CLASS_DEFINITIONS) {
    const cls = await ClassModel.create({
      class_name: def.class_name,
      session: activeSessionId,
      students: [],
      subjects: def.subjects.map((subName) => ({
        name: subName,
      })),
    });
    createdClassesMap.set(def.class_name, cls);
    console.log(`   ✓ Class created: ${cls.class_name} with ${cls.subjects.length} subjects`);
  }

  // 4. SEED STUDENTS
  console.log("\n4. Creating Students & Enrolling into Classes...");
  const defaultHashedPassword = await bcrypt.hash("Password@123", 10);
  let globalStudentCount = 0;
  const allCreatedStudents: any[] = [];

  for (const group of STUDENT_POOL) {
    const targetClass = createdClassesMap.get(group.class_name);
    if (!targetClass) continue;

    let rollNum = 1;
    for (const studentData of group.students) {
      globalStudentCount++;
      const rollNumberStr = rollNum.toString().padStart(2, "0");
      const aadhaarNum = 100000000000 + globalStudentCount * 12345;
      const serialNum = 2025000 + globalStudentCount;
      const avatarUrl = STUDENT_AVATARS[(globalStudentCount - 1) % STUDENT_AVATARS.length];

      const newStudent = await StudentModel.create({
        name: studentData.name,
        fatherName: studentData.fatherName,
        motherName: studentData.motherName,
        address: studentData.address,
        mobileNumber: studentData.mobile,
        adhaarNumber: aadhaarNum,
        serialNumber: serialNum,
        bloodGroup: studentData.bg,
        dob: new Date(studentData.dob),
        password: defaultHashedPassword,
        image_url: avatarUrl,
        image_public_id: `student_${serialNum}`,
        classes: [
          {
            class_id: targetClass._id,
            session_id: activeSessionId,
            rollnumber: rollNumberStr,
          },
        ],
      });

      targetClass.students.push(newStudent._id);
      allCreatedStudents.push({ student: newStudent, classDoc: targetClass, rollNumber: rollNumberStr });
      rollNum++;
    }

    await targetClass.save();
    console.log(`   ✓ Enrolled ${group.students.length} students into ${group.class_name}`);
  }

  console.log(`   ✓ Total students registered: ${allCreatedStudents.length}`);

  // 5. SEED MARKS
  console.log("\n5. Generating Examination Marks across all 4 Exam Types...");
  const examTypes = ["unitTest1", "unitTest2", "halfYearlyExam", "annualFinal"] as const;
  let totalMarksCount = 0;

  const marksToInsert: any[] = [];

  for (const item of allCreatedStudents) {
    const { student, classDoc, rollNumber } = item;
    const rollInt = parseInt(rollNumber, 10);

    // Create a realistic skill curve based on student roll number
    // Top rankers (Roll 1-3): ~88-97%
    // High-average (Roll 4-7): ~75-86%
    // Average (Roll 8-11): ~60-74%
    // Others: ~50-68%
    const baseScoreRatio =
      rollInt <= 3
        ? 0.88 + (rollInt % 3) * 0.04
        : rollInt <= 7
        ? 0.76 + (rollInt % 4) * 0.03
        : rollInt <= 11
        ? 0.63 + (rollInt % 3) * 0.04
        : 0.54 + (rollInt % 4) * 0.03;

    for (const subject of classDoc.subjects) {
      for (const exam of examTypes) {
        const max = examMaxMarks[exam];
        // Calculate realistic score with slight variation per subject & exam
        const subjectHash = subject.name.length;
        const variance = ((subjectHash + exam.length) % 7 - 3) * 0.025;
        const finalRatio = Math.min(0.98, Math.max(0.40, baseScoreRatio + variance));
        const obtained = Math.round(max * finalRatio);

        // Rare absent mark
        const isAbsent = rollInt === 11 && exam === "unitTest2" && subject.name.includes("Science");

        marksToInsert.push({
          student_id: student._id,
          class_id: classDoc._id,
          subject_id: subject._id.toString(),
          max,
          obtained: isAbsent ? 0 : obtained,
          examType: exam,
          absent: isAbsent,
        });
        totalMarksCount++;
      }
    }
  }

  // Insert marks in chunks
  const chunkSize = 200;
  for (let i = 0; i < marksToInsert.length; i += chunkSize) {
    await MarksModel.insertMany(marksToInsert.slice(i, i + chunkSize));
  }
  console.log(`   ✓ Created ${totalMarksCount} individual mark entries.`);

  // 6. SEED ATTENDANCE RECORDS (Daily Absentee Register)
  console.log("\n6. Generating Attendance Register for past 3 weeks...");
  // In this app, AttendanceModel records ABSENT students for given dates
  const testDates = [
    "2025-10-06", "2025-10-07", "2025-10-08", "2025-10-09", "2025-10-10",
    "2025-10-13", "2025-10-14", "2025-10-15", "2025-10-16", "2025-10-17",
    "2025-10-27", "2025-10-28", "2025-10-29", "2025-10-30", "2025-10-31",
  ];

  const attendanceRecords: any[] = [];
  for (const dateStr of testDates) {
    const middayDate = getISTMiddayDate(dateStr);

    for (const item of allCreatedStudents) {
      const { student, classDoc, rollNumber } = item;
      const rollInt = parseInt(rollNumber, 10);
      const dayNum = parseInt(dateStr.slice(-2), 10);

      // Deterministically pick 1-2 students absent on certain dates
      const isAbsentToday = (rollInt * 7 + dayNum) % 19 === 0;

      if (isAbsentToday) {
        attendanceRecords.push({
          student_id: student._id,
          class_id: classDoc._id,
          date: middayDate,
        });
      }
    }
  }

  await AttendanceModel.insertMany(attendanceRecords);
  console.log(`   ✓ Recorded ${attendanceRecords.length} attendance absentee logs over ${testDates.length} school days.`);

  // 7. SEED ASSIGNMENTS
  console.log("\n7. Posting Coursework & Daily Assignments...");
  const class10A = createdClassesMap.get("Class 10A");
  const class10B = createdClassesMap.get("Class 10B");
  const class9A = createdClassesMap.get("Class 9A");
  const class8A = createdClassesMap.get("Class 8A");

  const sampleAssignments = [
    {
      class_id: class10A._id,
      session_id: activeSessionId,
      date: new Date("2025-10-28T09:00:00.000Z"),
      assignments: [
        {
          subject: "Mathematics",
          title: "Trigonometric Identities & Applications",
          description: "Solve NCERT Exercise 8.4 questions 1 to 5. Prove identities using standard formulas and show all intermediate steps.",
          file: {
            image_url: "https://images.unsplash.com/photo-1635070041078-e363dbe005cb?w=600&auto=format&fit=crop&q=80",
            image_public_id: "math_ex_8_4",
          },
        },
        {
          subject: "Physics",
          title: "Light: Ray Diagrams for Spherical Lenses",
          description: "Draw ray diagrams for concave and convex lenses for object positions at 2F, between F and 2F, and between F and Optical Center.",
          file: {
            image_url: "https://images.unsplash.com/photo-1532094349884-543bc11b234d?w=600&auto=format&fit=crop&q=80",
            image_public_id: "phys_lenses_lab",
          },
        },
      ],
    },
    {
      class_id: class10A._id,
      session_id: activeSessionId,
      date: new Date("2025-10-25T10:30:00.000Z"),
      assignments: [
        {
          subject: "Computer Applications",
          title: "OOP in Java: Library Management Class",
          description: "Create a Java class 'Book' with fields title, author, price, and methods to compute fine on overdue return.",
          file: {
            image_url: "https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=600&auto=format&fit=crop&q=80",
            image_public_id: "java_oop_spec",
          },
        },
        {
          subject: "Chemistry",
          title: "Metals and Non-Metals: Reactivity Series",
          description: "Complete laboratory observation table on reactions of metals with dilute acids and water. Identify displacement reactions.",
          file: {
            image_url: "https://images.unsplash.com/photo-1532187863486-abf9dbad1b69?w=600&auto=format&fit=crop&q=80",
            image_public_id: "chem_reactivity",
          },
        },
      ],
    },
    {
      class_id: class10B._id,
      session_id: activeSessionId,
      date: new Date("2025-10-29T10:00:00.000Z"),
      assignments: [
        {
          subject: "Social Science",
          title: "Nationalism in Europe & India: Comparative Study",
          description: "Analyze the role of language and folklore in developing national sentiment in 19th-century Europe vs Indian freedom struggle.",
          file: {
            image_url: "https://images.unsplash.com/photo-1461360370896-922624d12aa1?w=600&auto=format&fit=crop&q=80",
            image_public_id: "soc_sci_hist",
          },
        },
        {
          subject: "Biology",
          title: "Life Processes: Respiration in Plants & Animals",
          description: "Explain aerobic vs anaerobic respiration pathways with balanced chemical equations. Submit diagrams in lab notebook.",
          file: {
            image_url: "https://images.unsplash.com/photo-1530497610245-94d3c16cda28?w=600&auto=format&fit=crop&q=80",
            image_public_id: "bio_respiration",
          },
        },
      ],
    },
    {
      class_id: class9A._id,
      session_id: activeSessionId,
      date: new Date("2025-10-27T08:30:00.000Z"),
      assignments: [
        {
          subject: "Biology",
          title: "Fundamental Unit of Life: Plant vs Animal Cell",
          description: "Prepare an illustrated comparative chart highlighting chloroplast, cell wall, vacuoles, and mitochondria differences.",
          file: {
            image_url: "https://images.unsplash.com/photo-1530497610245-94d3c16cda28?w=600&auto=format&fit=crop&q=80",
            image_public_id: "bio_cell_diagram",
          },
        },
        {
          subject: "English Literature",
          title: "Poetry Analysis - The Road Not Taken",
          description: "Write a 500-word critical evaluation explaining the metaphor of two diverging paths and the speaker's philosophical dilemma.",
          file: {
            image_url: "https://images.unsplash.com/photo-1455390582262-044cdead277a?w=600&auto=format&fit=crop&q=80",
            image_public_id: "eng_essay_prompt",
          },
        },
      ],
    },
    {
      class_id: class8A._id,
      session_id: activeSessionId,
      date: new Date("2025-10-26T11:00:00.000Z"),
      assignments: [
        {
          subject: "General Science",
          title: "Microorganisms: Friend and Foe",
          description: "Summarize useful applications of microorganisms in dairy, pharmaceuticals, and agriculture with 5 examples each.",
          file: {
            image_url: "https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=600&auto=format&fit=crop&q=80",
            image_public_id: "microbio_summary",
          },
        },
        {
          subject: "Social Science",
          title: "The Indian Constitution & Secularism",
          description: "List the 6 Fundamental Rights guaranteed by the Indian Constitution with brief definitions.",
          file: {
            image_url: "https://images.unsplash.com/photo-1589829545856-d10d557cf95f?w=600&auto=format&fit=crop&q=80",
            image_public_id: "civics_const_chart",
          },
        },
      ],
    },
  ];

  for (const item of sampleAssignments) {
    await AssignmentModel.create(item);
  }
  console.log(`   ✓ Posted ${sampleAssignments.length} assignment sets.`);

  // 8. SEED HOLIDAYS
  console.log("\n8. Scheduling Official Academic Holidays for 2025-26...");
  const holidaysData = [
    { date: "2025-04-14", title: "Dr. B.R. Ambedkar Jayanti", description: "National holiday observing Dr. Ambedkar's birth anniversary", duration: 1 },
    { date: "2025-04-18", title: "Good Friday", description: "Christian religious observance", duration: 1 },
    { date: "2025-05-01", title: "Labour Day", description: "International Workers' Day", duration: 1 },
    { date: "2025-05-15", title: "Summer Vacation", description: "Annual summer break for students and faculty", duration: 32 },
    { date: "2025-08-15", title: "Independence Day", description: "Flag hoisting ceremony and cultural performances", duration: 1 },
    { date: "2025-09-05", title: "Janmashtami", description: "Celebration of Lord Krishna's birth", duration: 1 },
    { date: "2025-10-02", title: "Mahatma Gandhi Jayanti", description: "National holiday honouring the Father of the Nation", duration: 1 },
    { date: "2025-10-20", title: "Dussehra Break", description: "Vijaya Dashami celebrations and festivities", duration: 5 },
    { date: "2025-11-01", title: "Diwali & Bhai Dooj Break", description: "Festival of Lights and Govardhan Puja holidays", duration: 4 },
    { date: "2025-11-15", title: "Guru Nanak Jayanti", description: "Parkash Utsav of Guru Nanak Dev Ji", duration: 1 },
    { date: "2025-12-25", title: "Winter Vacation & Christmas", description: "Winter break and New Year holidays", duration: 9 },
    { date: "2026-01-26", title: "Republic Day", description: "77th Republic Day parade and celebrations", duration: 1 },
    { date: "2026-03-04", title: "Maha Shivratri", description: "Hindu religious festival", duration: 1 },
    { date: "2026-03-24", title: "Holi Break", description: "Festival of Colors holiday", duration: 2 },
  ];

  for (const h of holidaysData) {
    await HolidayModel.create({
      ...h,
      date: new Date(`${h.date}T00:00:00.000Z`),
      session_id: activeSessionId,
    });
  }
  console.log(`   ✓ Scheduled ${holidaysData.length} institutional holidays.`);

  // 9. SEED ANNOUNCEMENTS
  console.log("\n9. Posting School Announcements...");
  const announcementsData = [
    {
      title: "Annual Sports Meet 2025-26",
      description: "Inter-house track and field events, relay races, and team championships will be held on Nov 22-24. Registration open with house captains.",
      date: new Date("2025-10-20T10:00:00.000Z"),
      attachment: "https://images.unsplash.com/photo-1461896836934-ffe607ba8211?w=600&auto=format&fit=crop&q=80",
    },
    {
      title: "Half-Yearly Examination Timetable Released",
      description: "The timetable for classes 8th, 9th, and 10th has been posted. Admit cards will be distributed by class teachers next Monday.",
      date: new Date("2025-10-15T09:30:00.000Z"),
    },
    {
      title: "Science & Robotics Fair 2025",
      description: "Students from grades 8 to 10 are invited to submit working prototypes and scientific models for the annual innovation exhibition.",
      date: new Date("2025-10-10T11:15:00.000Z"),
    },
    {
      title: "Parent-Teacher Meeting (PTM) Schedule",
      description: "PTM for Term 1 progress discussion will be conducted on Saturday from 9:00 AM to 1:00 PM in respective homerooms.",
      date: new Date("2025-10-05T08:00:00.000Z"),
    },
  ];

  for (const ann of announcementsData) {
    await AnnounementsModel.create(ann);
  }
  console.log(`   ✓ Published ${announcementsData.length} campus announcements.`);

  // 10. SEED FEE STRUCTURES
  console.log("\n10. Setting up Academic Fee Structures...");
  const feeStructure8th = await FeeStructureModel.create({
    session_id: activeSessionId,
    name: "Middle School Standard Fee Plan (Class 8)",
    class_ids: [
      createdClassesMap.get("Class 8A")._id.toString(),
      createdClassesMap.get("Class 8B")._id.toString(),
    ],
    fee_heads: [
      { head_id: "tuition", name: "Monthly Tuition Fee", amount: 1800, frequency: "monthly", priority: 1 },
      { head_id: "admission", name: "Annual Development / Admission", amount: 2500, frequency: "one_time", priority: 0 },
      { head_id: "exam", name: "Quarterly Examination Fee", amount: 600, frequency: "quarterly", priority: 2 },
    ],
    totalAnnualAmount: 26500,
  });

  const feeStructureHighSchool = await FeeStructureModel.create({
    session_id: activeSessionId,
    name: "Secondary School Fee Plan (Class 9 & 10)",
    class_ids: [
      createdClassesMap.get("Class 9A")._id.toString(),
      createdClassesMap.get("Class 9B")._id.toString(),
      createdClassesMap.get("Class 10A")._id.toString(),
      createdClassesMap.get("Class 10B")._id.toString(),
    ],
    fee_heads: [
      { head_id: "tuition", name: "Monthly Tuition Fee", amount: 2500, frequency: "monthly", priority: 1 },
      { head_id: "admission", name: "Annual Development / Registration", amount: 3500, frequency: "one_time", priority: 0 },
      { head_id: "exam", name: "Term Examination & Lab Fee", amount: 800, frequency: "quarterly", priority: 2 },
      { head_id: "computer", name: "Computer & ICT Charges", amount: 1200, frequency: "annual", priority: 3 },
    ],
    totalAnnualAmount: 37900,
  });
  console.log(`   ✓ Configured 2 Fee Structures covering all 6 classes.`);

  // 11. SEED CONCESSIONS & PAYMENTS
  console.log("\n11. Generating Sample Fee Collections & Concessions...");
  const adminUser = await UserModel.findOne({ role: "admin" }).lean();
  const collectorId = adminUser?._id as Types.ObjectId;

  // Let's grant 2 students scholarship concessions
  const student1 = allCreatedStudents[0].student;
  const student2 = allCreatedStudents[5].student;

  await StudentFeeCustomizationModel.create({
    student_id: student1._id,
    session_id: activeSessionId,
    discountType: "percentage",
    discountValue: 25,
    reason: "Academic Merit Scholarship (Top Ranker)",
  });

  await StudentFeeCustomizationModel.create({
    student_id: student2._id,
    session_id: activeSessionId,
    discountType: "fixed",
    discountValue: 5000,
    reason: "Sibling Concession Discount",
  });

  // Seed sample payments with auto receipts
  let receiptCounter = 1000;
  const samplePaymentsToInsert = [
    {
      student: allCreatedStudents[0].student,
      classDoc: allCreatedStudents[0].classDoc,
      amount: 6000,
      mode: "upi" as const,
      date: new Date("2025-04-10"),
      ref: "UPI982341209",
      remarks: "Term 1 initial payment",
    },
    {
      student: allCreatedStudents[1].student,
      classDoc: allCreatedStudents[1].classDoc,
      amount: 12000,
      mode: "bank_transfer" as const,
      date: new Date("2025-04-15"),
      ref: "NEFT-HDFC-99382",
      remarks: "First Half Session Fee",
    },
    {
      student: allCreatedStudents[2].student,
      classDoc: allCreatedStudents[2].classDoc,
      amount: 2500,
      mode: "cash" as const,
      date: new Date("2025-05-05"),
      remarks: "Admission charges paid at counter",
    },
    {
      student: allCreatedStudents[22].student, // Class 9A
      classDoc: allCreatedStudents[22].classDoc,
      amount: 8500,
      mode: "card" as const,
      date: new Date("2025-05-12"),
      ref: "POS-TXN-00192",
      remarks: "Q1 tuition and admission charges",
    },
    {
      student: allCreatedStudents[44].student, // Class 10A
      classDoc: allCreatedStudents[44].classDoc,
      amount: 15000,
      mode: "cheque" as const,
      date: new Date("2025-06-01"),
      ref: "CHQ-002914",
      remarks: "Advance semester payment",
    },
  ];

  for (const pay of samplePaymentsToInsert) {
    receiptCounter++;
    await FeePaymentModel.create({
      receiptNo: `REC-2025-${receiptCounter}`,
      student_id: pay.student._id,
      class_id: pay.classDoc._id,
      session_id: activeSessionId,
      amountPaid: pay.amount,
      paymentDate: pay.date,
      paymentMode: pay.mode,
      transactionRef: pay.ref,
      collectedBy: collectorId,
      remarks: pay.remarks,
      status: "completed",
      allocatedBreakdown: [
        {
          head_id: "tuition",
          feeHeadName: "Tuition & School Fee",
          amountAllocated: pay.amount,
          periodName: "Term 1",
          isFullySettled: false,
        },
      ],
    });
  }
  console.log(`   ✓ Recorded ${samplePaymentsToInsert.length} initial fee payment vouchers.`);

  console.log("\n================ SEEDING COMPLETE ================");
  console.log(`Summary:`);
  console.log(`- Sessions: 3 (Active: 2025-26)`);
  console.log(`- Classes: 6 (Class 8A, 8B, 9A, 9B, 10A, 10B)`);
  console.log(`- Students: ${allCreatedStudents.length} across all sections`);
  console.log(`- Total Marks: ${totalMarksCount} exam entries`);
  console.log(`- Attendance: ${attendanceRecords.length} records`);
  console.log(`- Assignments: ${sampleAssignments.length} sets`);
  console.log(`- Holidays: ${holidaysData.length} holidays`);
  console.log(`- Announcements: ${announcementsData.length} notices`);
  console.log("===================================================\n");

  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error("Error during seeding:", err);
  process.exit(1);
});
