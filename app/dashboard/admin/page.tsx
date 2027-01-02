'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Upload,
  FileCode,
  CheckCircle,
  AlertTriangle,
  Play,
  HelpCircle,
  Eye,
  Database,
  Code2,
  BookOpen,
  Layers,
  Users,
  Plus,
  Trash2,
  Edit,
  Download,
  BarChart,
  Search,
  Check,
  X,
  ShieldAlert,
  UserCheck,
  Clock,
  Sparkles,
  Package,
  FileText,
  Minus,
  Settings,
  FolderOpen,
  AlertCircle,
  ChevronRight,
  ChevronDown,
  DollarSign,
  Key,
  GripVertical,
  GraduationCap,
  Activity,
  Terminal,
  ExternalLink
} from 'lucide-react';

import toast from 'react-hot-toast';
import { cn } from '@/lib/utils';

import { useAuthStore } from '@/store/auth.store';
import { courseService, authService, paymentService } from '@/services';
import { Button } from '@/components/ui/Button';
import { AdminMCQManager } from '@/components/mcq/AdminMCQManager';
import { AdminPaper2Manager } from '@/components/paper2/AdminPaper2Manager';
import rehypeRaw from 'rehype-raw';
import ReactMarkdown from 'react-markdown';
import remarkMath from 'remark-math';
import remarkGfm from 'remark-gfm';
import rehypeKatex from 'rehype-katex';
import 'katex/dist/katex.min.css';

type Tab = 'uploader' | 'courses' | 'mcq' | 'paper2' | 'users' | 'content' | 'referrals' | 'access-codes';

export default function CourseAdminPage() {
  const { user, isAuthenticated, isLoading: authLoading } = useAuthStore();
  const router = useRouter();

  const [activeTab, setActiveTab] = useState<Tab>('courses');
  const [mounted, setMounted] = useState(false);

  // Uploader State
  const [jsonText, setJsonText] = useState('');
  const [courseData, setCourseData] = useState<any>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [selectedPreviewLesson, setSelectedPreviewLesson] = useState<any>(null);

  // Courses List / CRUD State
  const [courses, setCourses] = useState<any[]>([]);
  const [coursesLoading, setCoursesLoading] = useState(true);
  const [selectedCourse, setSelectedCourse] = useState<any>(null);
  const [isCourseModalOpen, setIsCourseModalOpen] = useState(false);
  const [isDeletingCourse, setIsDeletingCourse] = useState<string | null>(null);

  // Access Codes State
  const [accessCodes, setAccessCodes] = useState<any[]>([]);
  const [accessCodesLoading, setAccessCodesLoading] = useState(false);
  const [isGeneratingCode, setIsGeneratingCode] = useState(false);
  const [accessCodeCoins, setAccessCodeCoins] = useState<number>(2500);
  const [isDeletingCode, setIsDeletingCode] = useState<string | null>(null);

  // Granular JSON Upload State
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [importTarget, setImportTarget] = useState<{ type: 'module' | 'lesson'; courseId?: string; moduleId?: string } | null>(null);
  const [importJsonText, setImportJsonText] = useState('');
  const [isSavingImportJson, setIsSavingImportJson] = useState(false);

  // Drag and Drop State
  const [draggedModuleId, setDraggedModuleId] = useState<string | null>(null);
  const [draggedLessonId, setDraggedLessonId] = useState<string | null>(null);

  // Content Preview State
  const [previewItem, setPreviewItem] = useState<{ type: 'module' | 'lesson'; data: any } | null>(null);

  // Course JSON editor state
  const [isJsonModalOpen, setIsJsonModalOpen] = useState(false);
  const [jsonCourseId, setJsonCourseId] = useState<string | null>(null);
  const [jsonValue, setJsonValue] = useState('');
  const [isSavingJson, setIsSavingJson] = useState(false);
  const [isFetchingJson, setIsFetchingJson] = useState(false);

  // Course Content Browser state
  const [contentCourse, setContentCourse] = useState<any | null>(null);
  const [contentCourseLoading, setContentCourseLoading] = useState(false);
  const [expandedModules, setExpandedModules] = useState<Set<string>>(new Set());
  const [expandedLessons, setExpandedLessons] = useState<Set<string>>(new Set());
  // Editor modal for any item (module / lesson / section)
  const [editItem, setEditItem] = useState<{ type: 'module' | 'lesson' | 'section'; data: any } | null>(null);
  const [editForm, setEditForm] = useState<Record<string, any>>({});
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<{ type: 'module' | 'lesson' | 'section'; id: string } | null>(null);
  const [isDeletingItem, setIsDeletingItem] = useState(false);
  // Add item modal
  const [addItem, setAddItem] = useState<{ type: 'module' | 'lesson' | 'section'; parentId?: string; courseId?: string } | null>(null);
  const [addForm, setAddForm] = useState<Record<string, any>>({});
  const [isAddingItem, setIsAddingItem] = useState(false);

  // Users List / CRUD State
  const [usersList, setUsersList] = useState<any[]>([]);
  const [usersLoading, setUsersLoading] = useState(true);
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [isUserModalOpen, setIsUserModalOpen] = useState(false);
  const [isDeletingUser, setIsDeletingUser] = useState<string | null>(null);
  const [userSearch, setUserSearch] = useState('');
  const [userFilter, setUserFilter] = useState<'all' | 'enrolled' | 'c_active' | 'mysql_active' | 'subscribed'>('all');

  // User Learning Activity Modal State
  const [activityModalUser, setActivityModalUser] = useState<any>(null);
  const [userActivityData, setUserActivityData] = useState<any>(null);
  const [userActivityLoading, setUserActivityLoading] = useState(false);
  const [activityTab, setActivityTab] = useState<'courses' | 'c_editor' | 'mysql' | 'performance'>('courses');
  const [platformAnalytics, setPlatformAnalytics] = useState<any>(null);

  useEffect(() => {
    if (activeTab === 'users') {
      authService.getAdminPlatformAnalytics().then((r) => setPlatformAnalytics(r.data)).catch(() => {});
    }
  }, [activeTab]);


  // Course Form State
  const [courseForm, setCourseForm] = useState({
    title: '',
    description: '',
    thumbnail: '',
    price: 0,
    category: 'programming',
    is_free: false,
    is_active: true,
  });
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [thumbnailPreview, setThumbnailPreview] = useState<string | null>(null);

  // User Form State
  const [userForm, setUserForm] = useState({
    email: '',
    full_name: '',
    password: '',
    is_verified: false,
    is_active: true,
    is_staff: false,
    is_superuser: false,
    is_subscribed: false,
    subscription_expires_at: '',
    ai_coins: 0,
  });

  // Referral Stats state
  const [refStats, setRefStats] = useState<any>(null);
  const [refStatsLoading, setRefStatsLoading] = useState(false);
  const [withdrawals, setWithdrawals] = useState<any[]>([]);
  const [withdrawalsLoading, setWithdrawalsLoading] = useState(false);

  const fetchReferralStats = async () => {
    setRefStatsLoading(true);
    try {
      const { data } = await authService.getReferralStats();
      setRefStats(data);
    } catch {
      toast.error('Failed to load referral stats.');
    } finally {
      setRefStatsLoading(false);
    }
  };

  const fetchWithdrawals = async () => {
    setWithdrawalsLoading(true);
    try {
      const { data } = await authService.getAdminWithdrawals();
      setWithdrawals(Array.isArray(data) ? data : data?.results || []);
    } catch {
      toast.error('Failed to load withdrawal requests.');
    } finally {
      setWithdrawalsLoading(false);
    }
  };

  const handleUpdateWithdrawalStatus = async (id: string, newStatus: 'confirmed' | 'rejected') => {
    try {
      await authService.updateAdminWithdrawal(id, { status: newStatus });
      toast.success(`Withdrawal request marked as ${newStatus}.`);
      fetchWithdrawals();
      fetchReferralStats();
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || 'Failed to update withdrawal status.');
    }
  };

  // Access Codes API Handlers
  const fetchAccessCodes = async () => {
    setAccessCodesLoading(true);
    try {
      const { data } = await paymentService.listAccessCodes();
      setAccessCodes(data);
    } catch {
      toast.error('Failed to load access codes.');
    } finally {
      setAccessCodesLoading(false);
    }
  };

  const handleGenerateAccessCode = async () => {
    setIsGeneratingCode(true);
    try {
      const { data } = await paymentService.generateAccessCode(accessCodeCoins);
      toast.success(`Access code ${data.code} (${data.coins} coins) generated successfully!`);
      fetchAccessCodes();
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Failed to generate access code.');
    } finally {
      setIsGeneratingCode(false);
    }
  };

  const handleDeleteAccessCode = async (id: string) => {
    if (!confirm('Are you sure you want to delete this access code?')) return;
    setIsDeletingCode(id);
    try {
      await paymentService.deleteAccessCode(id);
      toast.success('Access code deleted successfully.');
      fetchAccessCodes();
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Failed to delete access code.');
    } finally {
      setIsDeletingCode(null);
    }
  };

  // Granular JSON Upload Handler
  const handleSaveImportJson = async () => {
    if (!importTarget) return;
    let parsed: any;
    try {
      parsed = JSON.parse(importJsonText);
    } catch (e: any) {
      toast.error('Invalid JSON: ' + e.message);
      return;
    }
    setIsSavingImportJson(true);
    try {
      if (importTarget.type === 'module') {
        await courseService.importModuleJson(importTarget.courseId!, parsed);
        toast.success('Module imported successfully!');
      } else {
        await courseService.importLessonJson(importTarget.moduleId!, parsed);
        toast.success('Lesson imported successfully!');
      }
      setIsImportModalOpen(false);
      setImportJsonText('');
      // Reload course content
      if (contentCourse) {
        const { data } = await courseService.getCourse(contentCourse.id);
        setContentCourse(data);
      }
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Failed to import JSON.');
    } finally {
      setIsSavingImportJson(false);
    }
  };

  // Drag and Drop Reordering Handlers
  const handleModuleDragStart = (e: React.DragEvent, id: string) => {
    e.dataTransfer.setData('text/plain', id);
    setDraggedModuleId(id);
  };

  const handleModuleDrop = async (e: React.DragEvent, targetId: string) => {
    e.preventDefault();
    if (!contentCourse || !draggedModuleId || draggedModuleId === targetId) return;

    const modulesList = [...(contentCourse.modules || [])];
    const draggedIdx = modulesList.findIndex(m => m.id === draggedModuleId);
    const targetIdx = modulesList.findIndex(m => m.id === targetId);
    if (draggedIdx === -1 || targetIdx === -1) return;

    const [dragged] = modulesList.splice(draggedIdx, 1);
    modulesList.splice(targetIdx, 0, dragged);

    const orderedIds = modulesList.map(m => m.id);
    try {
      await courseService.reorderModules(contentCourse.id, orderedIds);
      toast.success('Modules reordered successfully!');
      setContentCourse({
        ...contentCourse,
        modules: modulesList.map((m, idx) => ({ ...m, order: idx })),
      });
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Failed to reorder modules.');
    } finally {
      setDraggedModuleId(null);
    }
  };

  const handleLessonDragStart = (e: React.DragEvent, id: string) => {
    e.dataTransfer.setData('text/plain', id);
    setDraggedLessonId(id);
  };

  const handleLessonDrop = async (e: React.DragEvent, moduleId: string, targetId: string) => {
    e.preventDefault();
    if (!contentCourse || !draggedLessonId || draggedLessonId === targetId) return;

    const modulesList = [...(contentCourse.modules || [])];
    const modIdx = modulesList.findIndex(m => m.id === moduleId);
    if (modIdx === -1) return;

    const lessonsList = [...(modulesList[modIdx].lessons || [])];
    const draggedIdx = lessonsList.findIndex(l => l.id === draggedLessonId);
    const targetIdx = lessonsList.findIndex(l => l.id === targetId);
    if (draggedIdx === -1 || targetIdx === -1) return;

    const [dragged] = lessonsList.splice(draggedIdx, 1);
    lessonsList.splice(targetIdx, 0, dragged);

    const orderedIds = lessonsList.map(l => l.id);
    try {
      await courseService.reorderLessons(moduleId, orderedIds);
      toast.success('Lessons reordered successfully!');
      modulesList[modIdx] = {
        ...modulesList[modIdx],
        lessons: lessonsList.map((l, idx) => ({ ...l, order: idx })),
      };
      setContentCourse({
        ...contentCourse,
        modules: modulesList,
      });
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Failed to reorder lessons.');
    } finally {
      setDraggedLessonId(null);
    }
  };

  useEffect(() => { setMounted(true); }, []);

  useEffect(() => {
    if (activeTab === 'referrals') {
      fetchReferralStats();
      fetchWithdrawals();
    }
    if (activeTab === 'access-codes') {
      fetchAccessCodes();
    }
  }, [activeTab]);

  useEffect(() => {
    if (!mounted) return;
    if (authLoading) return;
    if (!isAuthenticated || !user?.is_staff) {
      toast.error('Access denied. Staff only.');
      router.push('/dashboard');
    } else {
      fetchCourses();
      fetchUsers();
    }
  }, [mounted, user, isAuthenticated, authLoading, router]);

  const fetchCourses = async () => {
    setCoursesLoading(true);
    try {
      const { data } = await courseService.getAdminCourses();
      const list = Array.isArray(data) ? data : (data?.results || []);
      setCourses(list);
    } catch (err) {
      toast.error('Failed to load courses.');
    } finally {
      setCoursesLoading(false);
    }
  };

  const fetchUsers = async () => {
    setUsersLoading(true);
    try {
      const { data } = await authService.getAdminUsers();
      const list = Array.isArray(data) ? data : (data?.results || []);
      setUsersList(list);
    } catch (err) {
      toast.error('Failed to load users.');
    } finally {
      setUsersLoading(false);
    }
  };

  if (!mounted || authLoading) {
    return (
      <div className="flex items-center justify-center min-h-[calc(100vh-56px)] bg-[#03001e]/10">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-neb-500"></div>
      </div>
    );
  }

  if (!user?.is_staff) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[calc(100vh-56px)] p-6 text-center">
        <AlertTriangle className="h-16 w-16 text-red-500 mb-4 animate-bounce" />
        <h1 className="text-2xl font-bold text-white mb-2">Access Denied</h1>
        <p className="text-gray-400 max-w-md">You do not have administrative privileges to access this dashboard.</p>
      </div>
    );
  }

  // Course handlers
  const handleOpenCourseEdit = (course: any) => {
    setSelectedCourse(course);
    setCourseForm({
      title: course.title,
      description: course.description || '',
      thumbnail: course.thumbnail || '',
      price: Number(course.price || 0),
      category: course.category || 'programming',
      is_free: !!course.is_free,
      is_active: !!course.is_active,
    });
    setThumbnailFile(null);
    setThumbnailPreview(course.thumbnail || null);
    setIsCourseModalOpen(true);
  };

  const handleOpenCourseCreate = () => {
    setSelectedCourse(null);
    setCourseForm({
      title: '',
      description: '',
      thumbnail: '',
      price: 0,
      category: 'programming',
      is_free: false,
      is_active: true,
    });
    setThumbnailFile(null);
    setThumbnailPreview(null);
    setIsCourseModalOpen(true);
  };

  const handleThumbnailFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setThumbnailFile(file);
      setThumbnailPreview(URL.createObjectURL(file));
    }
  };

  const handleClearThumbnail = () => {
    setThumbnailFile(null);
    setThumbnailPreview(null);
    setCourseForm({ ...courseForm, thumbnail: '' });
  };

  const handleSaveCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      let payload: any;
      if (thumbnailFile) {
        const formData = new FormData();
        formData.append('title', courseForm.title);
        formData.append('description', courseForm.description);
        formData.append('category', courseForm.category);
        formData.append('price', String(courseForm.price));
        formData.append('is_free', String(courseForm.is_free));
        formData.append('is_active', String(courseForm.is_active));
        formData.append('thumbnail', thumbnailFile);
        payload = formData;
      } else {
        payload = { ...courseForm };
      }

      if (selectedCourse) {
        await courseService.updateAdminCourse(selectedCourse.id, payload);
        toast.success('Course updated successfully!');
      } else {
        await courseService.createAdminCourse(payload);
        toast.success('Course created successfully!');
      }
      setIsCourseModalOpen(false);
      fetchCourses();
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Failed to save course.');
    }
  };

  const handleDeleteCourse = async (id: string) => {
    setIsDeletingCourse(id);
    try {
      await courseService.deleteAdminCourse(id);
      toast.success('Course deleted successfully!');
      fetchCourses();
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Failed to delete course.');
    } finally {
      setIsDeletingCourse(null);
    }
  };

  const handleOpenCourseJsonEdit = async (courseId: string) => {
    setJsonCourseId(courseId);
    setIsJsonModalOpen(true);
    setIsFetchingJson(true);
    setJsonValue('');
    try {
      const { data } = await courseService.exportAdminCourseJson(courseId);
      setJsonValue(JSON.stringify(data, null, 2));
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Failed to fetch course JSON.');
      setIsJsonModalOpen(false);
    } finally {
      setIsFetchingJson(false);
    }
  };

  const handleSaveCourseJson = async () => {
    if (!jsonCourseId) return;
    let parsed: any;
    try {
      parsed = JSON.parse(jsonValue);
    } catch (e: any) {
      toast.error('Invalid JSON: ' + e.message);
      return;
    }
    setIsSavingJson(true);
    try {
      await courseService.updateAdminCourseJson(jsonCourseId, parsed);
      toast.success('Course structure updated successfully!');
      setIsJsonModalOpen(false);
      fetchCourses();
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Failed to save course JSON.');
    } finally {
      setIsSavingJson(false);
    }
  };

  // User handlers
  const handleOpenUserEdit = (userData: any) => {
    setSelectedUser(userData);
    setUserForm({
      email: userData.email,
      full_name: userData.full_name || '',
      password: '', // blank by default
      is_verified: !!userData.is_verified,
      is_active: !!userData.is_active,
      is_staff: !!userData.is_staff,
      is_superuser: !!userData.is_superuser,
      is_subscribed: !!userData.is_subscribed,
      subscription_expires_at: userData.subscription_expires_at ? new Date(userData.subscription_expires_at).toISOString().slice(0, 16) : '',
      ai_coins: userData.ai_coins ?? Math.floor((userData.ai_tokens_balance || 0) / 1000),
    });
    setIsUserModalOpen(true);
  };

  const handleOpenUserCreate = () => {
    setSelectedUser(null);
    setUserForm({
      email: '',
      full_name: '',
      password: '',
      is_verified: false,
      is_active: true,
      is_staff: false,
      is_superuser: false,
      is_subscribed: false,
      subscription_expires_at: '',
      ai_coins: 0,
    });
    setIsUserModalOpen(true);
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload: any = { ...userForm };
    if (!payload.password) {
      delete payload.password; // Do not send empty password on edit
    }
    if (!payload.subscription_expires_at) {
      payload.subscription_expires_at = null;
    } else {
      payload.subscription_expires_at = new Date(payload.subscription_expires_at).toISOString();
    }

    try {
      if (selectedUser) {
        await authService.updateAdminUser(selectedUser.id, payload);
        toast.success('User updated successfully!');
      } else {
        if (!userForm.password) {
          toast.error('Password is required for new users.');
          return;
        }
        await authService.createAdminUser(payload);
        toast.success('User created successfully!');
      }
      setIsUserModalOpen(false);
      fetchUsers();
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Failed to save user.');
    }
  };

  const handleDeleteUser = async (id: string) => {
    setIsDeletingUser(id);
    try {
      await authService.deleteAdminUser(id);
      toast.success('User deleted successfully!');
      fetchUsers();
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Failed to delete user.');
    } finally {
      setIsDeletingUser(null);
    }
  };

  // Uploader Handlers
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      setJsonText(text);
      validateAndParse(text);
    };
    reader.readAsText(file);
  };

  const validateAndParse = (text: string) => {
    setValidationError(null);
    setCourseData(null);
    setSelectedPreviewLesson(null);

    if (!text.trim()) return;

    try {
      const parsed = JSON.parse(text);
      if (!parsed.title) throw new Error("Missing 'title' at course root level.");
      if (parsed.price !== undefined && typeof parsed.price !== 'number') throw new Error("'price' must be a number.");
      if (parsed.modules && !Array.isArray(parsed.modules)) throw new Error("'modules' must be an array.");

      if (parsed.modules) {
        parsed.modules.forEach((mod: any, mIdx: number) => {
          if (!mod.title) throw new Error(`Module index ${mIdx} is missing a 'title'.`);
          if (mod.lessons && !Array.isArray(mod.lessons)) throw new Error(`Lessons in module '${mod.title}' must be an array.`);
          if (mod.lessons) {
            mod.lessons.forEach((les: any, lIdx: number) => {
              if (!les.title) throw new Error(`Lesson index ${lIdx} in module '${mod.title}' is missing a 'title'.`);
              if (les.sections && !Array.isArray(les.sections)) throw new Error(`Sections in lesson '${les.title}' must be an array.`);
              if (les.exercises && !Array.isArray(les.exercises)) throw new Error(`Exercises in lesson '${les.title}' must be an array.`);
            });
          }
        });
      }

      setCourseData(parsed);
      toast.success('JSON parsed and validated successfully!');
    } catch (err: any) {
      setValidationError(err.message || 'Invalid JSON syntax.');
    }
  };

  const handleImport = async () => {
    if (!courseData) return;
    setIsUploading(true);
    try {
      await courseService.importCourse(courseData);
      toast.success('Course imported successfully!');
      setJsonText('');
      setCourseData(null);
      setSelectedPreviewLesson(null);
      fetchCourses();
    } catch (err: any) {
      toast.error(err.response?.data?.detail || 'Import failed. Check server logs.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleOpenUserActivity = async (u: any) => {
    setActivityModalUser(u);
    setUserActivityLoading(true);
    setUserActivityData(null);
    setActivityTab('courses');
    try {
      const res = await authService.getUserLearningActivity(u.id);
      setUserActivityData(res.data);
    } catch (e: any) {
      toast.error(e?.response?.data?.detail || 'Failed to load user activity data');
    } finally {
      setUserActivityLoading(false);
    }
  };

  const filteredUsers = usersList.filter(u => {
    const matchesSearch =
      u.email?.toLowerCase().includes(userSearch.toLowerCase()) ||
      (u.full_name && u.full_name.toLowerCase().includes(userSearch.toLowerCase())) ||
      (u.registration_number && String(u.registration_number).includes(userSearch));

    if (!matchesSearch) return false;

    if (userFilter === 'enrolled') {
      return (u.activity_summary?.enrolled_courses_count || 0) > 0;
    }
    if (userFilter === 'c_active') {
      return u.activity_summary?.c_editor?.is_active || u.activity_summary?.c_editor?.has_used;
    }
    if (userFilter === 'mysql_active') {
      return u.activity_summary?.mysql_lab?.is_active || u.activity_summary?.mysql_lab?.is_running || u.activity_summary?.mysql_lab?.has_used;
    }
    if (userFilter === 'subscribed') {
      return u.is_subscribed;
    }
    return true;
  });


  return (
    <div className="max-w-7xl mx-auto px-4 py-8 pb-24">
      {/* Header Banner */}
      <div className="mb-8 p-6 rounded-2xl bg-dark-900 border border-dark-800 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-dark-800/30 rounded-full blur-3xl pointer-events-none" />
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="text-[10px] uppercase font-bold tracking-widest px-2 py-0.5 rounded-full bg-neb-950 border border-neb-700/50 text-neb-400">
              Admin Portal
            </span>
            <span className="text-[10px] uppercase font-bold tracking-widest px-2 py-0.5 rounded-full bg-dark-950 border border-dark-800 text-gray-400">
              System Control
            </span>
          </div>
          <h1 className="text-3xl font-extrabold text-white tracking-tight flex items-center gap-3">
            <Layers className="h-8 w-8 text-neb-500" /> Nebcode Dashboard
          </h1>
          <p className="text-gray-400 text-sm mt-1 max-w-xl">
            Manage your online coding courses, oversee user permissions and subscriptions, and upload learning content templates.
          </p>
        </div>

        {/* Tab Controls */}
        <div className="w-full lg:w-auto overflow-x-auto scrollbar-none -mx-4 px-4 sm:mx-0 sm:px-0">
          <div className="flex items-center gap-1.5 bg-dark-950 border border-dark-850 p-1.5 rounded-xl w-max">
            <button
              onClick={() => setActiveTab('courses')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold tracking-wide transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                activeTab === 'courses' ? 'bg-neb-600 text-white shadow-md' : 'text-gray-400 hover:text-white'
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" /> Courses
            </button>
            <button
              onClick={() => setActiveTab('mcq')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold tracking-wide transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                activeTab === 'mcq' ? 'bg-neb-600 text-white shadow-md' : 'text-gray-400 hover:text-white'
              }`}
            >
              <FileText className="h-3.5 w-3.5" /> MCQ Papers
            </button>
            <button
              onClick={() => setActiveTab('paper2')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold tracking-wide transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                activeTab === 'paper2' ? 'bg-neb-600 text-white shadow-md' : 'text-gray-400 hover:text-white'
              }`}
            >
              <FileText className="h-3.5 w-3.5" /> Paper 2
            </button>
            <button
              onClick={() => setActiveTab('users')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold tracking-wide transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                activeTab === 'users' ? 'bg-neb-600 text-white shadow-md' : 'text-gray-400 hover:text-white'
              }`}
            >
              <Users className="h-3.5 w-3.5" /> Users CRUD
            </button>
            <button
              onClick={() => setActiveTab('uploader')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold tracking-wide transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                activeTab === 'uploader' ? 'bg-neb-600 text-white shadow-md' : 'text-gray-400 hover:text-white'
              }`}
            >
              <Settings className="h-3.5 w-3.5" /> JSON Import
            </button>
            <button
              onClick={() => setActiveTab('content')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold tracking-wide transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                activeTab === 'content' ? 'bg-neb-600 text-white shadow-md' : 'text-gray-400 hover:text-white'
              }`}
            >
              <FolderOpen className="h-3.5 w-3.5" /> Content Editor
            </button>
            <button
              onClick={() => setActiveTab('referrals')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold tracking-wide transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                activeTab === 'referrals' ? 'bg-neb-600 text-white shadow-md' : 'text-gray-400 hover:text-white'
              }`}
            >
              <DollarSign className="h-3.5 w-3.5" /> Referrals
            </button>
            <button
              onClick={() => setActiveTab('access-codes')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold tracking-wide transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                activeTab === 'access-codes' ? 'bg-neb-600 text-white shadow-md' : 'text-gray-400 hover:text-white'
              }`}
            >
              <Key className="h-3.5 w-3.5" /> Access Codes
            </button>
            <a
              href="/admin/ambassadors/applications"
              className="px-4 py-2 rounded-lg text-xs font-semibold tracking-wide transition-all flex items-center gap-1.5 whitespace-nowrap shrink-0 text-red-400 hover:text-white hover:bg-red-900/30 border border-red-900/40 ml-1"
            >
              <GraduationCap className="h-3.5 w-3.5" /> Ambassadors
            </a>
          </div>
        </div>
      </div>

      {/* Main Tab Views */}
      <div className="animate-in fade-in duration-300">

        {/* MCQ PAPERS TAB */}
        {activeTab === 'mcq' && <AdminMCQManager />}

        {/* PAPER 2 TAB */}
        {activeTab === 'paper2' && <AdminPaper2Manager />}
        
        {/* COURSES TAB */}
        {activeTab === 'courses' && (
          <div className="flex flex-col gap-6">
            <div className="flex items-center justify-between gap-4 flex-wrap">
              <div>
                <h2 className="text-xl font-bold text-white">Platform Courses</h2>
                <p className="text-xs text-gray-400">See all active and inactive courses. Create or modify course structures manually.</p>
              </div>
              <div className="flex items-center gap-3">
                <a
                  href="/course_example.json"
                  download="course_example.json"
                  className="px-4 py-2 bg-dark-900 hover:bg-dark-850 border border-dark-800 text-gray-300 hover:text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow"
                >
                  <Download className="h-4 w-4" /> Download Sample JSON
                </a>
                <Button onClick={handleOpenCourseCreate} className="shadow-neb bg-neb-600 hover:bg-neb-500 text-xs py-2 px-4 flex items-center gap-1">
                  <Plus className="h-4 w-4" /> Create Course
                </Button>
              </div>
            </div>

            {coursesLoading ? (
              <div className="flex items-center justify-center py-20 bg-dark-900/30 border border-dark-800 rounded-2xl">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-neb-500"></div>
              </div>
            ) : courses.length === 0 ? (
              <div className="flex flex-col items-center justify-center text-center p-12 bg-dark-900/20 border border-dark-800 rounded-2xl">
                <BookOpen className="h-12 w-12 text-dark-700 mb-3" />
                <h3 className="text-base font-bold text-white mb-1">No courses found</h3>
                <p className="text-xs text-gray-400 max-w-sm mb-4">You haven't uploaded or created any courses yet.</p>
                <Button onClick={handleOpenCourseCreate} size="sm">Create First Course</Button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {courses.map((c: any) => (
                  <div key={c.id} className="card p-0 bg-dark-900/40 border-dark-800 flex flex-col justify-between hover:border-dark-700 transition relative group overflow-hidden">
                    {/* Thumbnail Image Banner */}
                    {c.thumbnail ? (
                      <div className="relative w-full h-36 bg-dark-950 overflow-hidden border-b border-dark-800">
                        <img
                          src={c.thumbnail}
                          alt={c.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-dark-900/90 via-transparent to-transparent" />
                        <div className="absolute top-3 right-3 z-10">
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full backdrop-blur-md ${
                            c.is_active ? 'bg-green-950/80 border border-green-800/80 text-green-400' : 'bg-red-950/80 border border-red-800/80 text-red-400'
                          }`}>
                            {c.is_active ? 'Active' : 'Inactive'}
                          </span>
                        </div>
                        <div className="absolute bottom-2 left-4 z-10">
                          <span className="text-[9px] uppercase font-bold tracking-widest px-2 py-0.5 rounded bg-dark-950/80 border border-dark-800 text-neb-400 backdrop-blur-md">
                            {c.category}
                          </span>
                        </div>
                      </div>
                    ) : (
                      <div className="p-4 pb-0 flex items-center justify-between">
                        <span className="text-[9px] uppercase font-bold tracking-widest px-2.5 py-1 rounded bg-[#0d0d18] border border-dark-850 text-neb-400">
                          {c.category}
                        </span>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          c.is_active ? 'bg-green-950/50 border border-green-900/50 text-green-400' : 'bg-red-950/50 border border-red-900/50 text-red-400'
                        }`}>
                          {c.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </div>
                    )}

                    <div className="p-5 flex-1 flex flex-col justify-between">
                      <div>
                        <h3 className="text-base font-bold text-white mb-2 line-clamp-1">{c.title}</h3>
                        <p className="text-xs text-gray-400 line-clamp-3 mb-4">{c.description || 'No description provided.'}</p>
                      </div>

                    <div className="border-t border-dark-800 pt-4 mt-2 flex items-center justify-between gap-4">
                      <div>
                        <p className="text-[10px] text-gray-500">Modules count</p>
                        <p className="text-xs font-bold text-white">{c.module_count || 0} Modules</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-gray-500 text-right">Access Tier</p>
                        <p className="text-xs font-extrabold text-neb-450 text-right">
                          {c.is_free ? 'Free Tier' : 'Premium Only'}
                        </p>
                      </div>
                    </div>

                      {/* Quick actions hover overlay or button set */}
                      <div className="flex items-center gap-2 mt-4 pt-3 border-t border-dark-850/40">
                        <button
                          onClick={() => handleOpenCourseEdit(c)}
                          className="flex-1 py-1.5 bg-dark-800 hover:bg-dark-750 border border-dark-700 hover:text-white rounded-lg text-xs font-bold transition flex items-center justify-center gap-1"
                        >
                          <Edit className="h-3 w-3" /> Edit
                        </button>
                        <button
                          onClick={() => handleOpenCourseJsonEdit(c.id)}
                          className="px-3 py-1.5 bg-neb-950/40 hover:bg-neb-900/50 border border-neb-900/30 text-neb-400 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1"
                          title="Edit full course JSON structure"
                        >
                          <Code2 className="h-3 w-3" /> JSON
                        </button>
                        <button
                          onClick={() => {
                            if (confirm(`Are you sure you want to delete "${c.title}"?`)) {
                              handleDeleteCourse(c.id);
                            }
                          }}
                          disabled={isDeletingCourse === c.id}
                          className="px-3 py-1.5 bg-red-950/40 hover:bg-red-900/50 border border-red-900/30 text-red-400 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1 disabled:opacity-50"
                        >
                          <Trash2 className="h-3 w-3" /> {isDeletingCourse === c.id ? 'Deleting...' : 'Delete'}
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* USERS TAB */}
        {activeTab === 'users' && (
          <div className="flex flex-col gap-6">
            {/* Platform Usage Analytics (Day / Week / Month) */}
            {platformAnalytics && (
              <div className="bg-dark-900/50 border border-dark-800 rounded-2xl p-5 space-y-4">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div>
                    <h3 className="text-sm font-bold text-white">Platform Usage Overview</h3>
                    <p className="text-[11px] text-gray-400">Active students, study time, and Paper 1/2/3 activity per day, week, and month.</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                  {[
                    { label: 'Active Today', value: platformAnalytics.active_students?.today ?? 0, sub: `${Math.round((platformAnalytics.total_time_seconds?.today || 0) / 60)}m total` },
                    { label: 'Active This Week', value: platformAnalytics.active_students?.this_week ?? 0, sub: `${Math.round((platformAnalytics.total_time_seconds?.this_week || 0) / 3600)}h total` },
                    { label: 'Active This Month', value: platformAnalytics.active_students?.this_month ?? 0, sub: `${Math.round((platformAnalytics.total_time_seconds?.this_month || 0) / 3600)}h total` },
                    { label: 'Paper 1 Attempts', value: platformAnalytics.questions_answered?.paper1_attempts ?? 0, sub: 'Total MCQ runs' },
                    { label: 'Paper 2 Graded', value: platformAnalytics.questions_answered?.paper2_submissions ?? 0, sub: 'Sub-questions' },
                    { label: 'Paper 3 Graded', value: platformAnalytics.questions_answered?.paper3_submissions ?? 0, sub: 'Sub-tasks' },
                  ].map((stat) => (
                    <div key={stat.label} className="bg-dark-950 border border-dark-800 rounded-xl p-3">
                      <p className="text-[11px] text-gray-400">{stat.label}</p>
                      <p className="text-xl font-extrabold text-white mt-0.5">{stat.value}</p>
                      <p className="text-[10px] text-gray-500">{stat.sub}</p>
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-[11px]">
                  <div className="bg-dark-950 border border-dark-800 rounded-xl p-3">
                    <p className="font-bold text-gray-300 mb-2">Daily Active Students (Last 7d)</p>
                    <div className="space-y-1">
                      {(platformAnalytics.daily_trend || []).slice(-7).reverse().map((d: any) => (
                        <div key={d.date} className="flex justify-between text-gray-400">
                          <span className="font-mono">{d.date}</span>
                          <span className="text-white font-semibold">{d.active_students} students · {Math.round((d.total_seconds || 0) / 60)}m</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="bg-dark-950 border border-dark-800 rounded-xl p-3">
                    <p className="font-bold text-gray-300 mb-2">Weekly Active Students</p>
                    <div className="space-y-1">
                      {(platformAnalytics.weekly_trend || []).slice(-6).reverse().map((w: any) => (
                        <div key={w.week_start} className="flex justify-between text-gray-400">
                          <span className="font-mono">{w.week_start}</span>
                          <span className="text-white font-semibold">{w.active_students} students · {Math.round((w.total_seconds || 0) / 3600)}h</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="bg-dark-950 border border-dark-800 rounded-xl p-3">
                    <p className="font-bold text-gray-300 mb-2">Monthly Active Students</p>
                    <div className="space-y-1">
                      {(platformAnalytics.monthly_trend || []).slice().reverse().map((m: any) => (
                        <div key={m.month} className="flex justify-between text-gray-400">
                          <span className="font-mono">{m.month}</span>
                          <span className="text-white font-semibold">{m.active_students} students · {Math.round((m.total_seconds || 0) / 3600)}h</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className="flex items-center justify-between gap-4 flex-wrap">
              <div>
                <h2 className="text-xl font-bold text-white">Platform Users</h2>
                <p className="text-xs text-gray-400">Perform CRUD actions on platform users. Assign admin roles or manage subscriptions.</p>
              </div>
              <Button onClick={handleOpenUserCreate} className="shadow-neb bg-neb-600 hover:bg-neb-500 text-xs py-2 px-4 flex items-center gap-1">
                <Plus className="h-4 w-4" /> Create User
              </Button>
            </div>

            {/* User Search & Filter Bar */}
            <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 bg-dark-900/40 border border-dark-800 p-4 rounded-xl">
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
                <input
                  type="text"
                  placeholder="Search by full name, email, or registration number..."
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 text-xs bg-dark-950 border border-dark-800 rounded-lg outline-none text-white focus:border-neb-500 transition"
                />
              </div>

              {/* Filter Pills */}
              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  onClick={() => setUserFilter('all')}
                  className={cn(
                    "px-3 py-1.5 rounded-lg text-xs font-semibold transition",
                    userFilter === 'all' ? "bg-neb-600 text-white" : "bg-dark-950 text-gray-400 hover:text-white border border-dark-800"
                  )}
                >
                  All Users ({usersList.length})
                </button>
                <button
                  onClick={() => setUserFilter('enrolled')}
                  className={cn(
                    "px-3 py-1.5 rounded-lg text-xs font-semibold transition",
                    userFilter === 'enrolled' ? "bg-neb-600 text-white" : "bg-dark-950 text-gray-400 hover:text-white border border-dark-800"
                  )}
                >
                  Enrolled Courses
                </button>
                <button
                  onClick={() => setUserFilter('c_active')}
                  className={cn(
                    "px-3 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1.5",
                    userFilter === 'c_active' ? "bg-neb-600 text-white" : "bg-dark-950 text-gray-400 hover:text-white border border-dark-800"
                  )}
                >
                  <Code2 className="h-3 w-3" /> C Editor Users
                </button>
                <button
                  onClick={() => setUserFilter('mysql_active')}
                  className={cn(
                    "px-3 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1.5",
                    userFilter === 'mysql_active' ? "bg-neb-600 text-white" : "bg-dark-950 text-gray-400 hover:text-white border border-dark-800"
                  )}
                >
                  <Database className="h-3 w-3" /> MySQL Users
                </button>
                <button
                  onClick={() => setUserFilter('subscribed')}
                  className={cn(
                    "px-3 py-1.5 rounded-lg text-xs font-semibold transition",
                    userFilter === 'subscribed' ? "bg-neb-600 text-white" : "bg-dark-950 text-gray-400 hover:text-white border border-dark-800"
                  )}
                >
                  Subscribed
                </button>
              </div>
            </div>

            {usersLoading ? (
              <div className="flex items-center justify-center py-20 bg-dark-900/30 border border-dark-800 rounded-2xl">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-neb-500"></div>
              </div>
            ) : filteredUsers.length === 0 ? (
              <div className="flex flex-col items-center justify-center text-center p-12 bg-dark-900/20 border border-dark-800 rounded-2xl">
                <Users className="h-12 w-12 text-dark-700 mb-3" />
                <h3 className="text-base font-bold text-white mb-1">No users matched</h3>
                <p className="text-xs text-gray-400 max-w-sm">Try searching for a different name, email, or adjusting filter.</p>
              </div>
            ) : (
              <div className="card bg-dark-900/20 border border-dark-800 overflow-hidden shadow-xl">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-dark-950/80 border-b border-dark-800 text-gray-400 font-bold uppercase tracking-wider">
                        <th className="p-4">Reg No</th>
                        <th className="p-4">Email / Name</th>
                        <th className="p-4 text-center">Status</th>
                        <th className="p-4 text-center">Subscription</th>
                        <th className="p-4 text-center">Courses & Progress</th>
                        <th className="p-4 text-center">C Editor</th>
                        <th className="p-4 text-center">MySQL Lab</th>
                        <th className="p-4 text-center">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-dark-850">
                      {filteredUsers.map((u: any) => (
                        <tr key={u.id} className="hover:bg-dark-900/30 transition">
                          <td className="p-4 font-mono font-bold text-gray-400">
                            {u.registration_number ? `#${String(u.registration_number).padStart(4, '0')}` : 'N/A'}
                          </td>
                          <td className="p-4">
                            <div className="flex flex-col">
                              <span className="font-bold text-white">{u.full_name || 'No Name'}</span>
                              <span className="text-[10px] text-gray-500 mt-0.5">{u.email}</span>
                            </div>
                          </td>
                          <td className="p-4 text-center">
                            <div className="flex items-center justify-center gap-1.5 flex-wrap">
                              {u.is_superuser && (
                                <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-red-950/50 border border-red-800/40 text-red-400">
                                  Superuser
                                </span>
                              )}
                              {u.is_staff && (
                                <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-950/50 border border-amber-800/40 text-amber-400">
                                  Staff
                                </span>
                              )}
                              {u.is_verified ? (
                                <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-green-950/50 border border-green-800/40 text-green-400 flex items-center gap-0.5">
                                  <UserCheck className="h-2.5 w-2.5" /> Verified
                                </span>
                              ) : (
                                <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-gray-950/50 border border-gray-800/40 text-gray-450">
                                  Unverified
                                </span>
                              )}
                              {!u.is_active && (
                                <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-red-950/50 border border-red-850/50 text-red-500">
                                  Suspended
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="p-4 text-center">
                            {u.is_subscribed ? (
                              <div className="flex flex-col items-center">
                                <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-neb-950/50 border border-neb-800/45 text-neb-400 inline-flex items-center gap-0.5">
                                  <Sparkles className="h-2.5 w-2.5 text-neb-400" /> Premium
                                </span>
                                {u.subscription_expires_at && (
                                  <span className="text-[9px] text-gray-500 mt-1 flex items-center gap-0.5 font-mono">
                                    <Clock className="h-2.5 w-2.5" /> exp {new Date(u.subscription_expires_at).toLocaleDateString()}
                                  </span>
                                )}
                              </div>
                            ) : (
                              <span className="text-[9px] text-gray-500">Free Tier</span>
                            )}
                          </td>
                          <td className="p-4 text-center">
                            {u.activity_summary?.enrolled_courses_count ? (
                              <div className="flex flex-col items-center">
                                <span className="text-[10px] font-bold text-neb-400 bg-neb-950/60 border border-neb-800/40 px-2 py-0.5 rounded-full">
                                  {u.activity_summary.enrolled_courses_count} {u.activity_summary.enrolled_courses_count === 1 ? 'course' : 'courses'}
                                </span>
                                <div className="w-20 h-1.5 bg-dark-800 rounded-full overflow-hidden mt-1.5">
                                  <div
                                    className="h-full bg-gradient-to-r from-neb-600 to-neb-400 rounded-full"
                                    style={{ width: `${Math.min(100, u.activity_summary.overall_progress_percent || 0)}%` }}
                                  />
                                </div>
                                <span className="text-[9px] text-gray-400 font-mono mt-0.5">
                                  {u.activity_summary.overall_progress_percent}% avg
                                </span>
                              </div>
                            ) : (
                              <span className="text-[10px] text-gray-600">None enrolled</span>
                            )}
                          </td>
                          <td className="p-4 text-center">
                            {u.activity_summary?.c_editor?.is_active ? (
                              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-950/60 border border-emerald-800/50 text-[10px] font-bold text-emerald-400">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" /> Active Now
                              </span>
                            ) : u.activity_summary?.c_editor?.has_used ? (
                              <div className="flex flex-col items-center">
                                <span className="text-[10px] text-gray-300 font-medium">
                                  {u.activity_summary.c_editor.files_count} files
                                </span>
                                {u.activity_summary.c_editor.last_active && (
                                  <span className="text-[9px] text-gray-500 font-mono mt-0.5">
                                    {new Date(u.activity_summary.c_editor.last_active).toLocaleDateString()}
                                  </span>
                                )}
                              </div>
                            ) : (
                              <span className="text-[10px] text-gray-600">Never used</span>
                            )}
                          </td>
                          <td className="p-4 text-center">
                            {u.activity_summary?.mysql_lab?.is_running ? (
                              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-cyan-950/60 border border-cyan-800/50 text-[10px] font-bold text-cyan-400">
                                <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-ping" /> Running
                              </span>
                            ) : u.activity_summary?.mysql_lab?.is_active ? (
                              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-950/60 border border-emerald-800/50 text-[10px] font-bold text-emerald-400">
                                Active
                              </span>
                            ) : u.activity_summary?.mysql_lab?.has_used ? (
                              <div className="flex flex-col items-center">
                                <span className="text-[10px] text-gray-300 font-medium">Used previously</span>
                                {u.activity_summary.mysql_lab.last_active && (
                                  <span className="text-[9px] text-gray-500 font-mono mt-0.5">
                                    {new Date(u.activity_summary.mysql_lab.last_active).toLocaleDateString()}
                                  </span>
                                )}
                              </div>
                            ) : (
                              <span className="text-[10px] text-gray-600">Never used</span>
                            )}
                          </td>
                          <td className="p-4 text-center">
                            <div className="flex items-center justify-center gap-2">
                              <button
                                onClick={() => handleOpenUserActivity(u)}
                                className="p-1.5 bg-neb-950/50 hover:bg-neb-900/60 border border-neb-800/50 text-neb-400 hover:text-white rounded-lg transition"
                                title="View Learning & Tool Activity"
                              >
                                <Activity className="h-3.5 w-3.5" />
                              </button>
                              <button
                                onClick={() => handleOpenUserEdit(u)}
                                className="p-1.5 bg-dark-800 hover:bg-dark-700 border border-dark-700 text-gray-300 hover:text-white rounded-lg transition"
                                title="Edit User"
                              >
                                <Edit className="h-3.5 w-3.5" />
                              </button>
                              <button
                                onClick={() => {
                                  if (confirm(`Are you sure you want to delete user "${u.email}"?`)) {
                                    handleDeleteUser(u.id);
                                  }
                                }}
                                disabled={isDeletingUser === u.id || u.id === user.id}
                                className="p-1.5 bg-red-950/30 hover:bg-red-900/40 border border-red-900/25 text-red-400 rounded-lg transition disabled:opacity-50"
                                title="Delete User"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

              </div>
            )}
          </div>
        )}

        {/* CONTENT EDITOR TAB */}
        {activeTab === 'content' && (
          <div className="flex flex-col gap-6">
            {/* Course Selector */}
            <div className="flex items-center gap-4 flex-wrap">
              <div>
                <h2 className="text-xl font-bold text-white">Course Content Editor</h2>
                <p className="text-xs text-gray-400">Browse modules, lessons and sections. Click any item to edit its raw text (supports KaTeX / Markdown).</p>
              </div>
              <div className="ml-auto flex items-center gap-3">
                <select
                  className="bg-dark-900 border border-dark-800 text-gray-200 text-xs rounded-xl px-3 py-2 focus:outline-none focus:border-neb-600"
                  value={contentCourse?.id || ''}
                  onChange={async (e) => {
                    const id = e.target.value;
                    if (!id) { setContentCourse(null); return; }
                    setContentCourseLoading(true);
                    try {
                      const { data } = await courseService.getCourse(id);
                      setContentCourse(data);
                      setExpandedModules(new Set());
                      setExpandedLessons(new Set());
                    } catch { toast.error('Failed to load course content'); }
                    finally { setContentCourseLoading(false); }
                  }}
                >
                  <option value="">— Select a course —</option>
                  {courses.map((c: any) => <option key={c.id} value={c.id}>{c.title}</option>)}
                </select>
                 {contentCourse && (
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setAddItem({ type: 'module', courseId: contentCourse.id })}
                      className="flex items-center gap-1.5 px-3 py-2 bg-neb-700 hover:bg-neb-600 text-white text-xs font-bold rounded-xl transition"
                    >
                      <Plus className="h-3.5 w-3.5" /> Add Module
                    </button>
                    <button
                      onClick={() => { setImportTarget({ type: 'module', courseId: contentCourse.id }); setImportJsonText(''); setIsImportModalOpen(true); }}
                      className="flex items-center gap-1.5 px-3 py-2 bg-dark-800 hover:bg-dark-750 border border-dark-700 text-gray-305 hover:text-white text-xs font-bold rounded-xl transition shadow"
                    >
                      <Upload className="h-3.5 w-3.5 text-gray-400" /> Import Module JSON
                    </button>
                  </div>
                )}
              </div>
            </div>

            {contentCourseLoading && (
              <div className="flex items-center justify-center py-16">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-neb-500" />
              </div>
            )}

            {!contentCourse && !contentCourseLoading && (
              <div className="flex flex-col items-center justify-center py-20 bg-dark-900/20 border border-dark-800 rounded-2xl text-center">
                <Layers className="h-12 w-12 text-dark-700 mb-3" />
                <p className="text-gray-500 text-sm">Select a course above to browse its content</p>
              </div>
            )}

            {contentCourse && !contentCourseLoading && (
              <div className="flex flex-col gap-3">
                {(contentCourse.modules || []).length === 0 && (
                  <p className="text-gray-500 text-sm text-center py-8">No modules yet. Click &ldquo;Add Module&rdquo; to create one.</p>
                )}
                {(contentCourse.modules || []).map((mod: any) => (
                  <div
                    key={mod.id}
                    className={`border border-dark-800 rounded-2xl overflow-hidden transition-all ${
                      draggedModuleId === mod.id ? 'opacity-40 border-neb-600' : ''
                    }`}
                  >
                    {/* Module Header */}
                    <div
                      draggable
                      onDragStart={(e) => handleModuleDragStart(e, mod.id)}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => handleModuleDrop(e, mod.id)}
                      className="flex items-center gap-3 px-5 py-3 bg-dark-900/60 hover:bg-dark-900/80 transition cursor-pointer"
                      onClick={() => setExpandedModules(prev => { const n = new Set(prev); n.has(mod.id) ? n.delete(mod.id) : n.add(mod.id); return n; })}
                    >
                      <div className="text-gray-500 cursor-grab active:cursor-grabbing hover:text-gray-300 p-0.5 shrink-0" onClick={e => e.stopPropagation()}>
                        <GripVertical className="h-4 w-4" />
                      </div>
                      <span className="text-neb-400 w-4 flex items-center justify-center shrink-0">
                        {expandedModules.has(mod.id) ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
                      </span>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-bold text-white truncate flex items-center gap-1.5">
                          <Package className="h-3.5 w-3.5 text-neb-400 shrink-0" /> {mod.title}
                        </p>
                        <p className="text-[10px] text-gray-500">{(mod.lessons || []).length} lessons · order {mod.order}</p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0" onClick={e => e.stopPropagation()}>
                        <button onClick={() => setAddItem({ type: 'lesson', parentId: mod.id })}
                          className="p-1.5 text-neb-400 hover:bg-neb-900/30 rounded-lg transition" title="Add Lesson"><Plus className="h-3.5 w-3.5" /></button>
                        <button onClick={() => { setImportTarget({ type: 'lesson', moduleId: mod.id }); setImportJsonText(''); setIsImportModalOpen(true); }}
                          className="p-1.5 text-neb-450 hover:bg-neb-900/30 rounded-lg transition" title="Import Lesson JSON"><Upload className="h-3.5 w-3.5" /></button>
                        <button onClick={() => setPreviewItem({ type: 'module', data: mod })}
                          className="p-1.5 text-blue-450 hover:bg-blue-900/20 rounded-lg transition" title="Preview Module"><Eye className="h-3.5 w-3.5" /></button>
                        <button onClick={() => { setEditItem({ type: 'module', data: mod }); setEditForm({ title: mod.title, order: mod.order }); }}
                          className="p-1.5 text-gray-400 hover:text-white hover:bg-dark-800 rounded-lg transition" title="Edit"><Edit className="h-3.5 w-3.5" /></button>
                        <button onClick={() => setDeleteConfirm({ type: 'module', id: mod.id })}
                          className="p-1.5 text-red-450 hover:bg-red-900/20 rounded-lg transition" title="Delete"><Trash2 className="h-3.5 w-3.5" /></button>
                      </div>
                    </div>

                    {/* Lessons */}
                    {expandedModules.has(mod.id) && (
                      <div className="bg-dark-950/40 divide-y divide-dark-850/30">
                        {(mod.lessons || []).length === 0 && (
                          <p className="text-gray-600 text-xs text-center py-4">No lessons in this module.</p>
                        )}
                        {(mod.lessons || []).map((lesson: any) => (
                          <div key={lesson.id} className={draggedLessonId === lesson.id ? 'opacity-40 bg-dark-900/30' : ''}>
                            {/* Lesson Row */}
                            <div
                              draggable
                              onDragStart={(e) => handleLessonDragStart(e, lesson.id)}
                              onDragOver={(e) => e.preventDefault()}
                              onDrop={(e) => handleLessonDrop(e, mod.id, lesson.id)}
                              className="flex items-center gap-3 pl-10 pr-5 py-2.5 hover:bg-dark-900/40 transition cursor-pointer"
                              onClick={() => setExpandedLessons(prev => { const n = new Set(prev); n.has(lesson.id) ? n.delete(lesson.id) : n.add(lesson.id); return n; })}
                            >
                              <div className="text-gray-600 cursor-grab active:cursor-grabbing hover:text-gray-450 p-0.5 shrink-0" onClick={e => e.stopPropagation()}>
                                <GripVertical className="h-3.5 w-3.5" />
                              </div>
                              <span className="text-gray-500 w-4 flex items-center justify-center shrink-0">
                                {expandedLessons.has(lesson.id) ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
                              </span>
                              <div className="flex-1 min-w-0">
                                <p className="text-xs font-semibold text-gray-200 truncate flex items-center gap-1.5">
                                  <FileText className="h-3.5 w-3.5 text-gray-400 shrink-0" /> {lesson.title}
                                </p>
                                <p className="text-[10px] text-gray-600">
                                  {lesson.lesson_type} · order {lesson.order} · {(lesson.sections || []).length} sections · {(lesson.exercises || []).length} exercises
                                </p>
                              </div>
                              <div className="flex items-center gap-1 shrink-0" onClick={e => e.stopPropagation()}>
                                <button onClick={() => setAddItem({ type: 'section', parentId: lesson.id })}
                                  className="p-1.5 text-neb-400 hover:bg-neb-900/30 rounded-lg transition" title="Add Section"><Plus className="h-3.5 w-3.5" /></button>
                                <button onClick={() => setPreviewItem({ type: 'lesson', data: lesson })}
                                  className="p-1.5 text-blue-450 hover:bg-blue-900/20 rounded-lg transition" title="Preview Lesson"><Eye className="h-3.5 w-3.5" /></button>
                                <button onClick={() => { setEditItem({ type: 'lesson', data: lesson }); setEditForm({ title: lesson.title, content: lesson.content || '', video_url: lesson.video_url || '', lesson_type: lesson.lesson_type, order: lesson.order }); }}
                                  className="p-1.5 text-gray-400 hover:text-white hover:bg-dark-800 rounded-lg transition" title="Edit"><Edit className="h-3.5 w-3.5" /></button>
                                <button onClick={() => setDeleteConfirm({ type: 'lesson', id: lesson.id })}
                                  className="p-1.5 text-red-400 hover:bg-red-900/20 rounded-lg transition" title="Delete"><Trash2 className="h-3.5 w-3.5" /></button>
                              </div>
                            </div>

                            {/* Lesson Expanded Details (Content, Sections, Exercises) */}
                            {expandedLessons.has(lesson.id) && (
                              <div className="bg-dark-950/70 p-4 pl-16 space-y-4 border-t border-dark-850/40 divide-y divide-dark-850/30">
                                {/* Main Content Preview */}
                                {lesson.content && (
                                  <div className="pt-2">
                                    <p className="text-[10px] font-bold uppercase tracking-wider text-neb-400 mb-1 flex items-center gap-1">
                                      <FileText className="h-3 w-3" /> Lesson Body Content
                                    </p>
                                    <div className="bg-dark-900/80 p-3 rounded-lg border border-dark-800 text-xs text-gray-300 font-mono whitespace-pre-wrap max-h-40 overflow-y-auto">
                                      {lesson.content}
                                    </div>
                                  </div>
                                )}

                                {/* Sections List */}
                                <div className="pt-2">
                                  <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-2 flex items-center gap-1">
                                    <Layers className="h-3 w-3" /> Sections ({(lesson.sections || []).length})
                                  </p>
                                  {(lesson.sections || []).length === 0 ? (
                                    <p className="text-gray-600 text-[11px] italic">No extra sections in this lesson.</p>
                                  ) : (
                                    <div className="space-y-1.5">
                                      {(lesson.sections || []).map((sec: any) => (
                                        <div key={sec.id} className="flex items-center gap-3 p-2.5 bg-dark-900/50 rounded-lg border border-dark-800/60 hover:bg-dark-900 transition">
                                          <div className="flex-1 min-w-0">
                                            <p className="text-[11px] font-semibold text-gray-200 truncate flex items-center gap-1.5">
                                              <Minus className="h-3 w-3 text-neb-500 shrink-0" /> {sec.title}
                                            </p>
                                            <p className="text-[10px] text-gray-500 line-clamp-1">{(sec.content || '').slice(0, 100) || '(no content)'}</p>
                                          </div>
                                          <div className="flex items-center gap-1 shrink-0">
                                            <button onClick={() => { setEditItem({ type: 'section', data: sec }); setEditForm({ title: sec.title, content: sec.content || '', order: sec.order }); }}
                                              className="p-1.5 text-gray-400 hover:text-white hover:bg-dark-800 rounded-lg transition"><Edit className="h-3.5 w-3.5" /></button>
                                            <button onClick={() => setDeleteConfirm({ type: 'section', id: sec.id })}
                                              className="p-1.5 text-red-400 hover:bg-red-900/20 rounded-lg transition"><Trash2 className="h-3.5 w-3.5" /></button>
                                          </div>
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </div>

                                {/* Exercises List */}
                                <div className="pt-2">
                                  <p className="text-[10px] font-bold uppercase tracking-wider text-amber-400 mb-2 flex items-center gap-1">
                                    <Code2 className="h-3 w-3" /> Exercises ({(lesson.exercises || []).length})
                                  </p>
                                  {(lesson.exercises || []).length === 0 ? (
                                    <p className="text-gray-600 text-[11px] italic">No exercises in this lesson.</p>
                                  ) : (
                                    <div className="space-y-2">
                                      {(lesson.exercises || []).map((ex: any, exIdx: number) => (
                                        <div key={ex.id || exIdx} className="p-3 bg-dark-900/60 rounded-lg border border-amber-900/30 space-y-1.5">
                                          <div className="flex items-center justify-between gap-2">
                                            <span className="text-[10px] font-bold text-amber-400 uppercase tracking-wider">
                                              Exercise #{ex.order || exIdx + 1} ({ex.exercise_type || 'code'})
                                            </span>
                                          </div>
                                          <p className="text-xs text-gray-200 font-medium whitespace-pre-wrap">{ex.question}</p>
                                          {ex.starter_code && (
                                            <details className="mt-1">
                                              <summary className="text-[10px] text-gray-400 cursor-pointer hover:text-gray-200 font-mono">View Starter Code</summary>
                                              <pre className="mt-1 p-2 bg-black/40 rounded text-[11px] text-green-400 font-mono overflow-x-auto">{ex.starter_code}</pre>
                                            </details>
                                          )}
                                          {ex.answer?.correct_code && (
                                            <details className="mt-1">
                                              <summary className="text-[10px] text-emerald-400 cursor-pointer hover:text-emerald-300 font-mono">View Correct Code & Explanation</summary>
                                              <div className="mt-1 p-2 bg-black/50 rounded text-[11px] text-emerald-300 font-mono space-y-1 overflow-x-auto">
                                                <pre>{ex.answer.correct_code}</pre>
                                                {ex.answer.explanation && <p className="text-gray-400 text-[10px] font-sans pt-1 border-t border-dark-800">{ex.answer.explanation}</p>}
                                              </div>
                                            </details>
                                          )}
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* UPLOADER TAB */}
        {activeTab === 'uploader' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* JSON Editor / Uploader Panel */}
            <div className="lg:col-span-5 flex flex-col gap-6">
              <div className="card p-6 bg-dark-900/40 border-dark-800 flex flex-col gap-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-white flex items-center gap-2">
                    <FileCode className="h-5 w-5 text-neb-400" /> JSON Course Template
                  </h2>
                  <div className="flex items-center gap-2">
                    <a
                      href="/course_example.json"
                      download="course_example.json"
                      className="text-xs cursor-pointer px-2.5 py-1.5 rounded-lg bg-dark-950 border border-dark-850 hover:bg-dark-800 hover:text-white transition flex items-center gap-1"
                      title="Download clean sample format"
                    >
                      <Download className="h-3.5 w-3.5 text-gray-400" /> Template
                    </a>
                    <label className="text-xs cursor-pointer px-3 py-1.5 rounded-lg bg-dark-800 border border-dark-750 hover:bg-dark-705 hover:text-white transition flex items-center gap-1.5">
                      <Upload className="h-3.5 w-3.5 text-gray-400" /> Upload
                      <input type="file" accept=".json" onChange={handleFileUpload} className="hidden" />
                    </label>
                  </div>
                </div>

                <textarea
                  value={jsonText}
                  onChange={(e) => {
                    setJsonText(e.target.value);
                    validateAndParse(e.target.value);
                  }}
                  placeholder={`Provide course JSON, see downloadable template...`}
                  className="w-full h-[320px] md:h-[450px] bg-dark-950 font-mono text-xs text-gray-300 p-4 rounded-xl border border-dark-800 outline-none focus:border-neb-500/50 resize-y"
                  spellCheck={false}
                />

                {/* Validation Feedback */}
                {validationError && (
                  <div className="flex items-start gap-2 p-3 bg-red-950/20 border border-red-900/30 rounded-xl text-xs text-red-400 animate-in fade-in duration-300">
                    <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>{validationError}</span>
                  </div>
                )}

                {courseData && (
                  <div className="flex items-center gap-2 p-3 bg-green-950/20 border border-green-900/30 rounded-xl text-xs text-green-400 animate-in fade-in duration-300">
                    <CheckCircle className="h-4 w-4 shrink-0" />
                    <span>JSON structural checks passed successfully! Ready to import.</span>
                  </div>
                )}

                <Button
                  onClick={handleImport}
                  disabled={!courseData || isUploading}
                  isLoading={isUploading}
                  className="w-full bg-neb-600 hover:bg-neb-500 font-bold"
                >
                  Import Selected Course JSON
                </Button>
              </div>
            </div>

            {/* Real-time Formatting & Hierarchy Preview Panel */}
            <div className="lg:col-span-7 flex flex-col gap-6">
              <div className="card p-6 bg-dark-900/40 border-dark-800 flex flex-col gap-5 min-h-[480px]">
                <h2 className="text-base font-bold text-white flex items-center gap-2">
                  <Eye className="h-5 w-5 text-neb-400" /> Structure & Render Preview
                </h2>

                {!courseData ? (
                  <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
                    <BookOpen className="h-12 w-16 text-dark-700 mb-3" />
                    <p className="text-sm text-gray-500">Provide a valid JSON configuration on the left to review the formatting structure.</p>
                  </div>
                ) : (
                  <div className="flex flex-col gap-6 animate-in fade-in duration-500">
                    {/* Course Metadata Card */}
                    <div className="p-4 bg-dark-950/60 border border-dark-850 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-neb-950/40 border border-neb-800/30 text-neb-400">
                          {courseData.category || 'others'}
                        </span>
                        <h3 className="text-lg font-bold text-white mt-1.5">{courseData.title}</h3>
                        <p className="text-xs text-gray-400 mt-1">{courseData.description}</p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-xs text-gray-500">Access Tier</p>
                        <p className="text-sm font-bold text-neb-450">
                          {courseData.is_free ? 'Free Tier' : 'Premium Only'}
                        </p>
                      </div>
                    </div>

                    {/* Main Tree structure */}
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
                      {/* Modules & Lessons Tree */}
                      <div className="md:col-span-5 flex flex-col gap-3 max-h-[380px] overflow-y-auto pr-1">
                        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Hierarchy Outline</p>
                        {courseData.modules?.map((mod: any, mIdx: number) => (
                          <div key={mIdx} className="flex flex-col gap-1">
                            <div className="text-xs font-bold text-gray-300 bg-dark-950 px-2.5 py-1.5 rounded-lg border border-dark-850 truncate">
                              {mod.title}
                            </div>
                            <div className="pl-4 flex flex-col gap-1 border-l border-dark-800 ml-2 mt-1">
                              {mod.lessons?.map((les: any, lIdx: number) => (
                                <button
                                  key={lIdx}
                                  onClick={() => setSelectedPreviewLesson(les)}
                                  className={`text-left text-xs px-2.5 py-2 rounded-lg transition-all ${
                                    selectedPreviewLesson === les
                                      ? 'bg-neb-900/50 text-neb-400 border border-neb-800/40'
                                      : 'text-gray-400 hover:text-white hover:bg-dark-950/40 border border-transparent'
                                  }`}
                                >
                                  <span className="flex items-center gap-1.5"><FileText className="h-3.5 w-3.5 shrink-0" /> {les.title}</span>
                                </button>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Render preview for selected lesson */}
                      <div className="md:col-span-7 flex flex-col gap-4 border border-dark-850 bg-dark-950/40 p-4 rounded-xl max-h-[380px] overflow-y-auto">
                        {!selectedPreviewLesson ? (
                          <div className="h-full flex flex-col items-center justify-center text-center p-6 text-gray-500">
                            <HelpCircle className="h-8 w-8 mb-2 opacity-50" />
                            <p className="text-xs">Select a lesson from the outline to inspect content rendering.</p>
                          </div>
                        ) : (
                          <div className="flex flex-col gap-4">
                            <div>
                              <span className="text-[9px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-dark-800 text-gray-400">
                                {selectedPreviewLesson.lesson_type || 'text'}
                              </span>
                              <h4 className="text-sm font-bold text-white mt-1">{selectedPreviewLesson.title}</h4>
                            </div>

                            {/* YouTube Video Preview inside Previewer! */}
                            {selectedPreviewLesson.video_url && (() => {
                              const videoId = selectedPreviewLesson.video_url.match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([^&?/]+)/)?.[1];
                              if (videoId) {
                                return (
                                  <div className="w-full aspect-video rounded-lg overflow-hidden border border-dark-800 shadow">
                                    <iframe
                                      src={`https://www.youtube.com/embed/${videoId}?rel=0&modestbranding=1`}
                                      className="w-full h-full"
                                      allowFullScreen
                                      title="Video Preview"
                                    />
                                  </div>
                                );
                              }
                              return null;
                            })()}

                            {/* Rendering main content (Markdown + LaTeX) */}
                            {selectedPreviewLesson.content && (
                              <div className="p-3 bg-[#0d0d16]/30 border border-dark-850 rounded-lg">
                                <p className="text-[10px] text-gray-500 mb-2 font-semibold">Rendered Lesson Content:</p>
                                <div className="prose prose-invert prose-xs leading-relaxed max-w-none
                                  prose-headings:text-white prose-code:text-neb-400 prose-code:bg-dark-950 prose-code:rounded prose-code:px-1
                                  prose-pre:bg-dark-950 prose-pre:rounded-lg prose-pre:border prose-pre:border-dark-800 prose-pre:p-2.5">
                                  <ReactMarkdown
                                    remarkPlugins={[remarkMath]}
                                    rehypePlugins={[rehypeKatex, rehypeRaw as any]}
                                  >
                                    {selectedPreviewLesson.content}
                                  </ReactMarkdown>
                                </div>
                              </div>
                            )}

                            {/* Sections rendering */}
                            {selectedPreviewLesson.sections && selectedPreviewLesson.sections.length > 0 && (
                              <div className="flex flex-col gap-2.5">
                                <p className="text-[10px] text-gray-500 font-semibold">Hierarchy Subsections:</p>
                                {selectedPreviewLesson.sections.map((sect: any, sIdx: number) => (
                                  <div key={sIdx} className="p-3 bg-dark-950 border border-dark-850 rounded-lg">
                                    <h5 className="text-xs font-bold text-neb-400 mb-1">{sect.title}</h5>
                                    <div className="prose prose-invert prose-xs leading-relaxed max-w-none">
                                      <ReactMarkdown
                                        remarkPlugins={[remarkMath, remarkGfm]}
                                        rehypePlugins={[rehypeKatex, rehypeRaw as any]}
                                      >
                                        {sect.content}
                                      </ReactMarkdown>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}

                            {/* Exercises rendering */}
                            {selectedPreviewLesson.exercises && selectedPreviewLesson.exercises.length > 0 && (
                              <div className="flex flex-col gap-2.5">
                                <p className="text-[10px] text-gray-500 font-semibold">Interactive Exercises:</p>
                                {selectedPreviewLesson.exercises.map((ex: any, eIdx: number) => {
                                  const isSQL = ex.exercise_type === 'mysql';
                                  return (
                                    <div key={eIdx} className="p-3 bg-dark-950 border border-dark-850 rounded-lg flex flex-col gap-2">
                                      <div className="flex items-center justify-between">
                                        <span className="text-[9px] font-bold text-gray-500 uppercase">Exercise {eIdx + 1}</span>
                                        <span className={`text-[9px] font-bold px-2 py-0.5 rounded ${isSQL ? 'bg-blue-950/40 text-blue-400' : 'bg-neb-950/40 text-neb-400'}`}>
                                          {isSQL ? 'MySQL Terminal' : 'C Execution'}
                                        </span>
                                      </div>
                                      <div className="prose prose-invert prose-xs leading-relaxed max-w-none">
                                        <ReactMarkdown remarkPlugins={[remarkMath, remarkGfm]} rehypePlugins={[rehypeKatex]}>
                                          {ex.question}
                                        </ReactMarkdown>
                                      </div>
                                      {ex.starter_code && (
                                        <div>
                                          <p className="text-[9px] text-gray-500 mb-1">Starter Code Template:</p>
                                          <pre className="bg-[#05050b] text-gray-400 text-xs p-2 rounded-lg font-mono border border-dark-800/60 overflow-x-auto">
                                            <code>{ex.starter_code}</code>
                                          </pre>
                                        </div>
                                      )}
                                      {ex.answer && (
                                        <div className="p-2 bg-neb-950/20 border border-neb-900/30 rounded-lg text-xs">
                                          <p className="font-semibold text-neb-400 text-[10px]">Expected Answer:</p>
                                          <pre className="bg-dark-950 text-green-300 p-1.5 rounded font-mono text-[10px] mt-1 border border-dark-850">
                                            <code>{ex.answer.correct_code}</code>
                                          </pre>
                                          {ex.answer.explanation && (
                                            <p className="text-gray-450 text-[10px] mt-1.5"><strong>Explanation:</strong> {ex.answer.explanation}</p>
                                          )}
                                        </div>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* REFERRALS TAB */}
        {activeTab === 'referrals' && (
          <div className="flex flex-col gap-6">
            <div>
              <h2 className="text-xl font-bold text-white">Referral Program Statistics</h2>
              <p className="text-xs text-gray-400">Monitor total distributed rewards, pending withdrawals, and active referral balances.</p>
            </div>

            {refStatsLoading ? (
              <div className="flex items-center justify-center py-20 bg-dark-900/30 border border-dark-800 rounded-2xl">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-neb-500"></div>
              </div>
            ) : !refStats ? (
              <div className="flex flex-col items-center justify-center text-center p-12 bg-dark-900/20 border border-dark-800 rounded-2xl">
                <AlertCircle className="h-12 w-12 text-dark-700 mb-3" />
                <h3 className="text-base font-bold text-white mb-1">Failed to load stats</h3>
                <Button onClick={fetchReferralStats} size="sm">Retry</Button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                  {/* Total Distributed Card */}
                  <div className="card p-6 bg-dark-900/40 border-dark-800 flex flex-col justify-between">
                    <div>
                      <span className="text-[10px] uppercase font-bold tracking-widest text-neb-450">Total Rewards Distributed</span>
                      <h3 className="text-3xl font-extrabold text-white mt-2">{(refStats.total_given_out || 0).toLocaleString()} FRS</h3>
                      <p className="text-xs text-gray-500 mt-2">Cumulative sum of all rewards generated by user subscription referrals.</p>
                    </div>
                  </div>

                  {/* Remaining Balance Card */}
                  <div className="card p-6 bg-dark-900/40 border-dark-800 flex flex-col justify-between">
                    <div>
                      <span className="text-[10px] uppercase font-bold tracking-widest text-amber-450">Remaining User Balances</span>
                      <h3 className="text-3xl font-extrabold text-white mt-2">{(refStats.total_balance_remaining || 0).toLocaleString()} FRS</h3>
                      <p className="text-xs text-gray-500 mt-2">Total cash currently sitting in user accounts eligible for future withdrawals.</p>
                    </div>
                  </div>

                  {/* Pending Payouts Card */}
                  <div className="card p-6 bg-dark-900/40 border-dark-800 flex flex-col justify-between">
                    <div>
                      <span className="text-[10px] uppercase font-bold tracking-widest text-indigo-400">Pending Withdrawals</span>
                      <h3 className="text-3xl font-extrabold text-white mt-2">{(refStats.total_pending || 0).toLocaleString()} FRS</h3>
                      <p className="text-xs text-gray-500 mt-2">Funds requested by users that are currently awaiting admin approval.</p>
                    </div>
                  </div>

                  {/* Confirmed Payouts Card */}
                  <div className="card p-6 bg-dark-900/40 border-dark-800 flex flex-col justify-between">
                    <div>
                      <span className="text-[10px] uppercase font-bold tracking-widest text-emerald-400">Paid Out Withdrawals</span>
                      <h3 className="text-3xl font-extrabold text-white mt-2">{(refStats.total_withdrawn || 0).toLocaleString()} FRS</h3>
                      <p className="text-xs text-gray-500 mt-2">Total referral rewards already transferred and confirmed via Mobile Money.</p>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col gap-4 mt-4">
                  <div>
                    <h3 className="text-base font-bold text-white">Withdrawal Requests</h3>
                    <p className="text-xs text-gray-400">Approve or reject Mobile Money withdrawal requests submitted by referrers.</p>
                  </div>

                  {withdrawalsLoading ? (
                    <div className="flex items-center justify-center py-12 bg-dark-900/30 border border-dark-800 rounded-2xl">
                      <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-neb-500"></div>
                    </div>
                  ) : withdrawals.length === 0 ? (
                    <div className="flex flex-col items-center justify-center text-center p-12 bg-dark-900/20 border border-dark-800 rounded-2xl">
                      <AlertCircle className="h-10 w-10 text-dark-700 mb-2" />
                      <h4 className="text-sm font-bold text-white mb-1">No withdrawal requests found</h4>
                      <p className="text-xs text-gray-450">Users haven't requested any withdrawals yet.</p>
                    </div>
                  ) : (
                    <div className="card bg-dark-900/20 border border-dark-800 overflow-hidden shadow-xl">
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-xs">
                          <thead>
                            <tr className="bg-dark-950/80 border-b border-dark-800 text-gray-400 font-bold uppercase tracking-wider">
                              <th className="p-4">User</th>
                              <th className="p-4">MoMo Name</th>
                              <th className="p-4">MoMo Number</th>
                              <th className="p-4">Amount</th>
                              <th className="p-4">Date</th>
                              <th className="p-4 text-center">Status</th>
                              <th className="p-4 text-center">Actions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-dark-850">
                            {withdrawals.map((w: any) => (
                              <tr key={w.id} className="hover:bg-dark-900/30 transition">
                                <td className="p-4 font-semibold text-white">
                                  {w.user_email || 'Unknown User'}
                                </td>
                                <td className="p-4 text-gray-350">{w.momo_name}</td>
                                <td className="p-4 font-mono text-gray-450">{w.momo_number}</td>
                                <td className="p-4 font-bold text-white">
                                  {w.amount.toLocaleString()} XAF
                                </td>
                                <td className="p-4 text-gray-500">
                                  {new Date(w.created_at).toLocaleDateString()}
                                </td>
                                <td className="p-4 text-center">
                                  <span
                                    className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                      w.status === 'confirmed'
                                        ? 'bg-emerald-950/50 border border-emerald-800/40 text-emerald-450'
                                        : w.status === 'rejected'
                                        ? 'bg-red-950/50 border border-red-800/40 text-red-400'
                                        : 'bg-amber-950/50 border border-amber-800/40 text-amber-450'
                                    }`}
                                  >
                                    {w.status}
                                  </span>
                                </td>
                                <td className="p-4 text-center">
                                  {w.status === 'pending' ? (
                                    <div className="flex items-center justify-center gap-2">
                                      <button
                                        onClick={() => handleUpdateWithdrawalStatus(w.id, 'confirmed')}
                                        className="p-1 rounded bg-emerald-950/30 border border-emerald-800/50 hover:bg-emerald-800 hover:text-white text-emerald-450 transition-all"
                                        title="Approve & Send Notification"
                                      >
                                        <Check className="h-3.5 w-3.5" />
                                      </button>
                                      <button
                                        onClick={() => handleUpdateWithdrawalStatus(w.id, 'rejected')}
                                        className="p-1 rounded bg-red-950/30 border border-red-800/50 hover:bg-red-800 hover:text-white text-red-400 transition-all"
                                        title="Reject & Refund Balance"
                                      >
                                        <X className="h-3.5 w-3.5" />
                                      </button>
                                    </div>
                                  ) : (
                                    <span className="text-gray-600 text-[10px] italic">Processed</span>
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        )}

        {/* ACCESS CODES TAB */}
        {activeTab === 'access-codes' && (
          <div className="flex flex-col gap-6 animate-in fade-in duration-300">
            <div className="flex items-center justify-between gap-4 flex-wrap">
              <div>
                <h2 className="text-xl font-bold text-white">Access Codes</h2>
                <p className="text-xs text-gray-400">Generate and manage unique 6-character premium registration access codes.</p>
              </div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <div className="flex items-center gap-2 bg-dark-950 border border-dark-800 rounded-lg px-3 py-1.5">
                  <label className="text-[11px] font-semibold text-gray-400 whitespace-nowrap">Coins:</label>
                  <input
                    type="number"
                    min={0}
                    step={100}
                    value={accessCodeCoins}
                    onChange={(e) => setAccessCodeCoins(Math.max(0, Number(e.target.value) || 0))}
                    className="w-24 bg-transparent text-xs font-bold text-amber-400 outline-none"
                  />
                </div>
                <Button
                  onClick={handleGenerateAccessCode}
                  isLoading={isGeneratingCode}
                  className="shadow-neb bg-neb-600 hover:bg-neb-500 text-xs py-2 px-4 flex items-center gap-1.5 font-bold"
                >
                  <Plus className="h-4 w-4" /> Generate Access Code
                </Button>
              </div>
            </div>

            {accessCodesLoading ? (
              <div className="flex items-center justify-center py-20 bg-dark-900/30 border border-dark-800 rounded-2xl">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-neb-500"></div>
              </div>
            ) : accessCodes.length === 0 ? (
              <div className="flex flex-col items-center justify-center text-center p-12 bg-dark-900/20 border border-dark-800 rounded-2xl">
                <Key className="h-12 w-12 text-dark-700 mb-3" />
                <h3 className="text-base font-bold text-white mb-1">No access codes found</h3>
                <p className="text-xs text-gray-400 max-w-sm mb-4">Click the button above to generate your first premium access code.</p>
              </div>
            ) : (
              <div className="card bg-dark-900/20 border border-dark-800 overflow-hidden shadow-xl">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-dark-950/80 border-b border-dark-800 text-gray-400 font-bold uppercase tracking-wider">
                        <th className="p-4">Access Code</th>
                        <th className="p-4">Coins</th>
                        <th className="p-4">Status</th>
                        <th className="p-4">Redeemed By</th>
                        <th className="p-4">Redeemed At</th>
                        <th className="p-4">Expiry Date</th>
                        <th className="p-4">Created By</th>
                        <th className="p-4">Created At</th>
                        <th className="p-4 text-center">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-dark-850">
                      {accessCodes.map((ac: any) => (
                        <tr key={ac.id} className="hover:bg-dark-900/30 transition">
                          <td className="p-4 font-mono font-bold text-neb-450 text-sm">
                            {ac.code}
                          </td>
                          <td className="p-4 font-bold text-amber-400">
                            {(ac.coins ?? 2500).toLocaleString()}
                          </td>
                          <td className="p-4">
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                                ac.is_used
                                  ? 'bg-red-950/50 border border-red-900/40 text-red-405'
                                  : 'bg-emerald-950/50 border border-emerald-800/40 text-emerald-450'
                              }`}
                            >
                              {ac.is_used ? 'Used' : 'Unused'}
                            </span>
                          </td>
                          <td className="p-4 text-gray-300 font-semibold">{ac.used_by_email || '—'}</td>
                          <td className="p-4 text-gray-400">
                            {ac.used_at ? new Date(ac.used_at).toLocaleString() : '—'}
                          </td>
                          <td className="p-4 text-gray-400">
                            {ac.expires_at ? new Date(ac.expires_at).toLocaleString() : '—'}
                          </td>
                          <td className="p-4 text-gray-300">{ac.created_by_email || 'System'}</td>
                          <td className="p-4 text-gray-455">
                            {new Date(ac.created_at).toLocaleDateString()}
                          </td>
                          <td className="p-4 text-center">
                            <button
                              disabled={isDeletingCode === ac.id}
                              onClick={() => handleDeleteAccessCode(ac.id)}
                              className="p-1.5 rounded bg-red-950/30 border border-red-800/50 hover:bg-red-800 hover:text-white text-red-400 transition-all disabled:opacity-50"
                              title="Delete Access Code"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* COURSE CREATION/EDIT MODAL */}
      {isCourseModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="bg-dark-950 border border-dark-800 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden animate-in zoom-in duration-200">
            <div className="px-6 py-4 bg-dark-900 border-b border-dark-800 flex items-center justify-between">
              <h3 className="font-bold text-white text-base">
                {selectedCourse ? `Edit Course: ${selectedCourse.title}` : 'Create New Course'}
              </h3>
              <button onClick={() => setIsCourseModalOpen(false)} className="text-gray-400 hover:text-white transition">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCourse} className="p-6 space-y-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-gray-400">Course Title</label>
                <input
                  type="text"
                  required
                  value={courseForm.title}
                  onChange={(e) => setCourseForm({ ...courseForm, title: e.target.value })}
                  placeholder="e.g. Mastering Advanced MySQL"
                  className="w-full px-3.5 py-2 text-xs bg-dark-900 border border-dark-800 rounded-lg outline-none text-white focus:border-neb-500 transition"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-gray-400">Description</label>
                <textarea
                  value={courseForm.description}
                  onChange={(e) => setCourseForm({ ...courseForm, description: e.target.value })}
                  placeholder="Provide a detailed outline of this course..."
                  className="w-full h-24 px-3.5 py-2 text-xs bg-dark-900 border border-dark-800 rounded-lg outline-none text-white focus:border-neb-500 transition resize-none"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-gray-400">Course Thumbnail Image</label>
                
                {thumbnailPreview ? (
                  <div className="relative w-full h-36 rounded-xl overflow-hidden border border-dark-800 bg-dark-900 group">
                    <img
                      src={thumbnailPreview}
                      alt="Thumbnail Preview"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center gap-3 transition">
                      <label className="cursor-pointer px-3 py-1.5 bg-dark-800 hover:bg-dark-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 border border-dark-700 transition">
                        <Upload className="h-3.5 w-3.5" />
                        <span>Change Image</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleThumbnailFileChange}
                          className="hidden"
                        />
                      </label>
                      <button
                        type="button"
                        onClick={handleClearThumbnail}
                        className="px-3 py-1.5 bg-red-500/20 hover:bg-red-500/30 text-red-400 rounded-lg text-xs font-semibold flex items-center gap-1.5 border border-red-500/30 transition"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Remove</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-dark-800 hover:border-neb-500/50 rounded-xl cursor-pointer bg-dark-900/50 hover:bg-dark-900 transition text-center p-4">
                    <div className="p-2.5 rounded-full bg-neb-500/10 text-neb-400 mb-2">
                      <Upload className="h-5 w-5" />
                    </div>
                    <span className="text-xs font-medium text-gray-300">Click to upload course image</span>
                    <span className="text-[10px] text-gray-500 mt-1">PNG, JPG, WEBP or SVG (Recommended 16:9)</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleThumbnailFileChange}
                      className="hidden"
                    />
                  </label>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5 col-span-2">
                  <label className="text-xs font-semibold text-gray-400">Category</label>
                  <select
                    value={courseForm.category}
                    onChange={(e) => setCourseForm({ ...courseForm, category: e.target.value })}
                    className="w-full px-3.5 py-2 text-xs bg-dark-900 border border-dark-800 rounded-lg outline-none text-white focus:border-neb-500 transition"
                  >
                    <option value="programming">Programming</option>
                    <option value="mysql">MySQL</option>
                    <option value="others">Others</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center gap-6 pt-2">
                <label className="flex items-center gap-2.5 cursor-pointer text-xs text-gray-300">
                  <input
                    type="checkbox"
                    checked={courseForm.is_active}
                    onChange={(e) => setCourseForm({ ...courseForm, is_active: e.target.checked })}
                    className="rounded bg-dark-900 border-dark-800 text-neb-600 focus:ring-0"
                  />
                  <span>Publish / Active Status</span>
                </label>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-dark-850">
                <button
                  type="button"
                  onClick={() => setIsCourseModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-xs font-bold text-gray-400 hover:text-white bg-transparent border border-dark-800 hover:bg-dark-900 transition"
                >
                  Cancel
                </button>
                <Button type="submit" className="bg-neb-600 hover:bg-neb-500 text-xs py-2 px-5">
                  Save Changes
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* USER CREATION/EDIT MODAL */}
      {isUserModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="bg-dark-950 border border-dark-800 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden animate-in zoom-in duration-200">
            <div className="px-6 py-4 bg-dark-900 border-b border-dark-800 flex items-center justify-between">
              <h3 className="font-bold text-white text-base">
                {selectedUser ? `Edit User: ${selectedUser.email}` : 'Create New User'}
              </h3>
              <button onClick={() => setIsUserModalOpen(false)} className="text-gray-400 hover:text-white transition">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveUser} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-gray-400">Email Address</label>
                  <input
                    type="email"
                    required
                    disabled={!!selectedUser}
                    value={userForm.email}
                    onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
                    placeholder="email@nebcode.com"
                    className="w-full px-3.5 py-2 text-xs bg-dark-900 border border-dark-800 rounded-lg outline-none text-white focus:border-neb-500 transition disabled:opacity-50"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-gray-400">Full Name</label>
                  <input
                    type="text"
                    required
                    value={userForm.full_name}
                    onChange={(e) => setUserForm({ ...userForm, full_name: e.target.value })}
                    placeholder="e.g. Ngwa Frank"
                    className="w-full px-3.5 py-2 text-xs bg-dark-900 border border-dark-800 rounded-lg outline-none text-white focus:border-neb-500 transition"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-gray-400">
                  Password {selectedUser && <span className="text-[10px] text-gray-500">(leave blank to keep current)</span>}
                </label>
                <input
                  type="password"
                  required={!selectedUser}
                  value={userForm.password}
                  onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
                  placeholder="Min 8 characters"
                  className="w-full px-3.5 py-2 text-xs bg-dark-900 border border-dark-800 rounded-lg outline-none text-white focus:border-neb-500 transition"
                />
              </div>

              {/* Roles configuration */}
              <div className="border border-dark-800 p-3.5 rounded-xl space-y-2.5">
                <span className="text-[10px] uppercase font-bold tracking-wider text-gray-500">System Roles</span>
                
                <div className="grid grid-cols-2 gap-3">
                  <label className="flex items-center gap-2 cursor-pointer text-xs text-gray-300">
                    <input
                      type="checkbox"
                      checked={userForm.is_staff}
                      onChange={(e) => setUserForm({ ...userForm, is_staff: e.target.checked })}
                      className="rounded bg-dark-900 border-dark-800 text-neb-600 focus:ring-0"
                    />
                    <span>Staff Member</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer text-xs text-gray-300">
                    <input
                      type="checkbox"
                      checked={userForm.is_superuser}
                      onChange={(e) => setUserForm({ ...userForm, is_superuser: e.target.checked })}
                      className="rounded bg-dark-900 border-dark-800 text-neb-600 focus:ring-0"
                    />
                    <span>Superuser</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer text-xs text-gray-300">
                    <input
                      type="checkbox"
                      checked={userForm.is_verified}
                      onChange={(e) => setUserForm({ ...userForm, is_verified: e.target.checked })}
                      className="rounded bg-dark-900 border-dark-800 text-neb-600 focus:ring-0"
                    />
                    <span>Email Verified</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer text-xs text-gray-300">
                    <input
                      type="checkbox"
                      checked={userForm.is_active}
                      onChange={(e) => setUserForm({ ...userForm, is_active: e.target.checked })}
                      className="rounded bg-dark-900 border-dark-800 text-neb-600 focus:ring-0"
                    />
                    <span>Active Account</span>
                  </label>
                </div>
              </div>

              {/* Subscription configuration */}
              <div className="border border-dark-800 p-3.5 rounded-xl space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] uppercase font-bold tracking-wider text-gray-500">Yearly Subscription</span>
                  <label className="flex items-center gap-2 cursor-pointer text-xs text-gray-300">
                    <input
                      type="checkbox"
                      checked={userForm.is_subscribed}
                      onChange={(e) => setUserForm({ ...userForm, is_subscribed: e.target.checked })}
                      className="rounded bg-dark-900 border-dark-800 text-neb-600 focus:ring-0"
                    />
                    <span className="font-semibold text-neb-400">Active Subscription</span>
                  </label>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-gray-400">Subscription Expiration Date</label>
                  <input
                    type="datetime-local"
                    disabled={!userForm.is_subscribed}
                    value={userForm.subscription_expires_at}
                    onChange={(e) => setUserForm({ ...userForm, subscription_expires_at: e.target.value })}
                    className="w-full px-3.5 py-2 text-xs bg-dark-900 border border-dark-800 rounded-lg outline-none text-white focus:border-neb-500 transition disabled:opacity-50"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-amber-400">AI Coins (1 coin = 1,000 tokens)</label>
                  <input
                    type="number"
                    min={0}
                    value={userForm.ai_coins}
                    onChange={(e) => setUserForm({ ...userForm, ai_coins: Math.max(0, Number(e.target.value) || 0) })}
                    className="w-full px-3.5 py-2 text-xs bg-dark-900 border border-dark-800 rounded-lg outline-none text-amber-300 font-bold focus:border-amber-500 transition"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-dark-850">
                <button
                  type="button"
                  onClick={() => setIsUserModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-xs font-bold text-gray-400 hover:text-white bg-transparent border border-dark-800 hover:bg-dark-900 transition"
                >
                  Cancel
                </button>
                <Button type="submit" className="bg-neb-600 hover:bg-neb-500 text-xs py-2 px-5">
                  Save Changes
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── User Learning & Tool Activity Modal ── */}
      {activityModalUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="bg-dark-950 border border-dark-800 rounded-2xl w-full max-w-4xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="p-6 bg-dark-900 border-b border-dark-800 flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-neb-950 border border-neb-800/60 flex items-center justify-center text-neb-400 font-extrabold text-sm">
                  {activityModalUser.full_name?.[0] || activityModalUser.email?.[0] || 'U'}
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-bold text-white text-base">
                      {activityModalUser.full_name || 'Anonymous Student'}
                    </h3>
                    {activityModalUser.registration_number && (
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-dark-800 border border-dark-700 text-gray-300">
                        #{String(activityModalUser.registration_number).padStart(4, '0')}
                      </span>
                    )}
                    {activityModalUser.is_subscribed && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-neb-950 border border-neb-800/60 text-neb-400">
                        Premium Subscriber
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-gray-400 mt-0.5">{activityModalUser.email}</p>
                </div>
              </div>
              <button
                onClick={() => setActivityModalUser(null)}
                className="text-gray-400 hover:text-white p-1 rounded-lg hover:bg-dark-800 transition"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Sub-header Tabs */}
            <div className="flex items-center gap-2 px-6 pt-3 bg-dark-950 border-b border-dark-850 overflow-x-auto scrollbar-none">
              <button
                onClick={() => setActivityTab('courses')}
                className={cn(
                  "pb-3 text-xs font-bold flex items-center gap-2 border-b-2 transition whitespace-nowrap shrink-0",
                  activityTab === 'courses' ? "border-neb-500 text-white" : "border-transparent text-gray-400 hover:text-gray-200"
                )}
              >
                <BookOpen className="h-4 w-4 text-neb-400" />
                <span>Registered Courses & Progress</span>
                {userActivityData?.courses && (
                  <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-dark-850 text-gray-300">
                    {userActivityData.courses.filter((c: any) => c.is_enrolled).length}
                  </span>
                )}
              </button>

              <button
                onClick={() => setActivityTab('c_editor')}
                className={cn(
                  "pb-3 text-xs font-bold flex items-center gap-2 border-b-2 transition whitespace-nowrap shrink-0",
                  activityTab === 'c_editor' ? "border-neb-500 text-white" : "border-transparent text-gray-400 hover:text-gray-200"
                )}
              >
                <Code2 className="h-4 w-4 text-neb-400" />
                <span>C Editor Sandbox</span>
                {userActivityData?.c_editor?.is_active && (
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                )}
              </button>

              <button
                onClick={() => setActivityTab('mysql')}
                className={cn(
                  "pb-3 text-xs font-bold flex items-center gap-2 border-b-2 transition whitespace-nowrap shrink-0",
                  activityTab === 'mysql' ? "border-neb-500 text-white" : "border-transparent text-gray-400 hover:text-gray-200"
                )}
              >
                <Database className="h-4 w-4 text-neb-400" />
                <span>MySQL Database Lab</span>
                {userActivityData?.mysql_lab?.is_running && (
                  <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
                )}
              </button>

              <button
                onClick={() => setActivityTab('performance')}
                className={cn(
                  "pb-3 text-xs font-bold flex items-center gap-2 border-b-2 transition whitespace-nowrap shrink-0",
                  activityTab === 'performance' ? "border-neb-500 text-white" : "border-transparent text-gray-400 hover:text-gray-200"
                )}
              >
                <BarChart className="h-4 w-4 text-emerald-400" />
                <span>Performance &amp; Time</span>
              </button>
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {userActivityLoading ? (
                <div className="flex flex-col items-center justify-center py-20">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-neb-500 mb-3" />
                  <p className="text-xs text-gray-400">Loading student activity and progress...</p>
                </div>
              ) : !userActivityData ? (
                <div className="text-center py-12 text-gray-500 text-xs">
                  No activity details found for this user.
                </div>
              ) : (
                <>
                  {/* TAB 1: COURSES & PROGRESS */}
                  {activityTab === 'courses' && (
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div className="bg-dark-900/50 border border-dark-800 p-4 rounded-xl">
                          <span className="text-xs text-gray-400">Enrolled Courses</span>
                          <p className="text-2xl font-extrabold text-white mt-1">
                            {userActivityData.courses.filter((c: any) => c.is_enrolled).length}
                          </p>
                        </div>
                        <div className="bg-dark-900/50 border border-dark-800 p-4 rounded-xl">
                          <span className="text-xs text-gray-400">Completed Courses</span>
                          <p className="text-2xl font-extrabold text-green-400 mt-1">
                            {userActivityData.courses.filter((c: any) => c.is_completed).length}
                          </p>
                        </div>
                        <div className="bg-dark-900/50 border border-dark-800 p-4 rounded-xl">
                          <span className="text-xs text-gray-400">Certificates Earned</span>
                          <p className="text-2xl font-extrabold text-neb-400 mt-1">
                            {userActivityData.courses.filter((c: any) => c.has_certificate).length}
                          </p>
                        </div>
                      </div>

                      <h4 className="text-xs uppercase font-bold tracking-wider text-gray-400 pt-2">Course Breakdown</h4>
                      <div className="space-y-3">
                        {userActivityData.courses.map((c: any) => (
                          <div
                            key={c.id}
                            className={cn(
                              "p-4 rounded-xl border transition flex flex-col md:flex-row md:items-center justify-between gap-4",
                              c.is_enrolled ? "bg-dark-900/40 border-dark-800" : "bg-dark-950/40 border-dark-900 opacity-60"
                            )}
                          >
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-1">
                                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-dark-950 text-neb-400 border border-dark-850">
                                  {c.category}
                                </span>
                                {c.is_enrolled && (
                                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-green-950/60 border border-green-800/40 text-green-400">
                                    Enrolled ({c.enrollment_type})
                                  </span>
                                )}
                                {c.has_certificate && (
                                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-950/60 border border-amber-800/40 text-amber-400 flex items-center gap-1">
                                    <GraduationCap className="h-3 w-3" /> Certificate: {c.certificate_number}
                                  </span>
                                )}
                              </div>
                              <h5 className="font-bold text-sm text-white truncate">{c.title}</h5>
                              <p className="text-[11px] text-gray-400 mt-0.5">
                                {c.completed_lessons_count} of {c.total_lessons} lessons completed
                                {c.last_activity && (
                                  <span className="text-gray-500 ml-2">· Last active {new Date(c.last_activity).toLocaleDateString()}</span>
                                )}
                              </p>
                            </div>

                            <div className="flex items-center gap-4 shrink-0">
                              <div className="flex flex-col items-end w-32">
                                <div className="flex justify-between w-full text-[11px] font-mono text-gray-300 mb-1">
                                  <span>Progress</span>
                                  <span className="font-bold text-white">{c.percent}%</span>
                                </div>
                                <div className="w-full h-2 bg-dark-800 rounded-full overflow-hidden">
                                  <div
                                    className="h-full bg-gradient-to-r from-neb-600 to-neb-400 rounded-full"
                                    style={{ width: `${c.percent}%` }}
                                  />
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* TAB 2: C EDITOR SANDBOX */}
                  {activityTab === 'c_editor' && (
                    <div className="space-y-5">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div className="bg-dark-900/50 border border-dark-800 p-4 rounded-xl">
                          <span className="text-xs text-gray-400">Live Status</span>
                          <div className="mt-1">
                            {userActivityData.c_editor.is_active ? (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-950 border border-emerald-800 text-xs font-bold text-emerald-400">
                                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" /> Active in Editor Now
                              </span>
                            ) : (
                              <span className="text-sm font-semibold text-gray-400">Inactive</span>
                            )}
                          </div>
                        </div>

                        <div className="bg-dark-900/50 border border-dark-800 p-4 rounded-xl">
                          <span className="text-xs text-gray-400">Total Project Files</span>
                          <p className="text-2xl font-extrabold text-white mt-1">
                            {userActivityData.c_editor.files_count}
                          </p>
                        </div>

                        <div className="bg-dark-900/50 border border-dark-800 p-4 rounded-xl">
                          <span className="text-xs text-gray-400">Last Code Activity</span>
                          <p className="text-xs font-mono font-bold text-gray-300 mt-2">
                            {userActivityData.c_editor.last_active ? new Date(userActivityData.c_editor.last_active).toLocaleString() : 'Never'}
                          </p>
                        </div>
                      </div>

                      <div className="border border-dark-800 rounded-xl overflow-hidden bg-dark-900/30">
                        <div className="px-4 py-3 bg-dark-950 border-b border-dark-800">
                          <h4 className="text-xs uppercase font-bold tracking-wider text-gray-400">
                            User C Project Files ({userActivityData.c_editor.files.length})
                          </h4>
                        </div>
                        {userActivityData.c_editor.files.length === 0 ? (
                          <div className="p-8 text-center text-xs text-gray-500">
                            No files created in C workspace yet.
                          </div>
                        ) : (
                          <table className="w-full text-left text-xs">
                            <thead>
                              <tr className="border-b border-dark-800 text-gray-400">
                                <th className="p-3 pl-4">File Name</th>
                                <th className="p-3">Language</th>
                                <th className="p-3">Size</th>
                                <th className="p-3 pr-4 text-right">Last Saved</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-dark-850">
                              {userActivityData.c_editor.files.map((f: any) => (
                                <tr key={f.id} className="hover:bg-dark-900/40">
                                  <td className="p-3 pl-4 font-mono font-medium text-white flex items-center gap-2">
                                    <Code2 className="h-3.5 w-3.5 text-neb-400" />
                                    <span>{f.name}</span>
                                  </td>
                                  <td className="p-3 text-gray-400 uppercase font-mono text-[10px]">{f.language}</td>
                                  <td className="p-3 text-gray-400 font-mono text-[10px]">{f.size_chars} chars</td>
                                  <td className="p-3 pr-4 text-right text-gray-400 font-mono text-[10px]">
                                    {new Date(f.updated_at).toLocaleString()}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        )}
                      </div>
                    </div>
                  )}

                  {/* TAB 3: MYSQL LAB */}
                  {activityTab === 'mysql' && (
                    <div className="space-y-5">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div className="bg-dark-900/50 border border-dark-800 p-4 rounded-xl">
                          <span className="text-xs text-gray-400">MySQL Sandbox</span>
                          <div className="mt-1">
                            {userActivityData.mysql_lab.is_running ? (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-cyan-950 border border-cyan-800 text-xs font-bold text-cyan-400">
                                <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" /> Container Running
                              </span>
                            ) : userActivityData.mysql_lab.is_active ? (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-950 border border-emerald-800 text-xs font-bold text-emerald-400">
                                Active Recently
                              </span>
                            ) : (
                              <span className="text-sm font-semibold text-gray-400">Stopped / Idle</span>
                            )}
                          </div>
                        </div>

                        <div className="bg-dark-900/50 border border-dark-800 p-4 rounded-xl">
                          <span className="text-xs text-gray-400">Isolated Database</span>
                          <p className="text-sm font-mono font-bold text-cyan-400 mt-1">
                            {userActivityData.mysql_lab.database_name}
                          </p>
                        </div>

                        <div className="bg-dark-900/50 border border-dark-800 p-4 rounded-xl">
                          <span className="text-xs text-gray-400">Last Query / Session</span>
                          <p className="text-xs font-mono font-bold text-gray-300 mt-2">
                            {userActivityData.mysql_lab.last_active ? new Date(userActivityData.mysql_lab.last_active).toLocaleString() : 'Never'}
                          </p>
                        </div>
                      </div>

                      <div className="border border-dark-800 rounded-xl p-5 bg-dark-900/30 space-y-4">
                        <h4 className="text-xs uppercase font-bold tracking-wider text-gray-400">
                          Database Environment Specification
                        </h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                          <div className="p-3 bg-dark-950 rounded-lg border border-dark-850">
                            <span className="text-gray-500 block mb-0.5">Database Name</span>
                            <span className="font-mono text-white font-bold">{userActivityData.mysql_lab.database_name}</span>
                          </div>
                          <div className="p-3 bg-dark-950 rounded-lg border border-dark-850">
                            <span className="text-gray-500 block mb-0.5">Container Target</span>
                            <span className="font-mono text-white font-bold">{userActivityData.mysql_lab.container_name || 'nebcode-mysql-shared'}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* TAB 4: PERFORMANCE & TIME */}
                  {activityTab === 'performance' && userActivityData.performance && (
                    <div className="space-y-5">
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                        {[
                          { label: 'Today', s: userActivityData.performance.summary?.today_seconds || 0 },
                          { label: 'This Week', s: userActivityData.performance.summary?.week_seconds || 0 },
                          { label: 'This Month', s: userActivityData.performance.summary?.month_seconds || 0 },
                          { label: 'All Time', s: userActivityData.performance.summary?.all_time_seconds || 0 },
                        ].map((item) => (
                          <div key={item.label} className="bg-dark-900/50 border border-dark-800 p-3.5 rounded-xl">
                            <span className="text-[11px] text-gray-400">{item.label}</span>
                            <p className="text-xl font-extrabold text-white mt-1">
                              {Math.floor(item.s / 3600)}h {Math.floor((item.s % 3600) / 60)}m
                            </p>
                          </div>
                        ))}
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        {(['paper1', 'paper2', 'paper3'] as const).map((pk) => {
                          const q = userActivityData.performance.questions_answered?.[pk] || { today: 0, week: 0, month: 0, total: 0 };
                          return (
                            <div key={pk} className="bg-dark-900/50 border border-dark-800 p-3.5 rounded-xl text-xs">
                              <span className="font-bold text-white uppercase">{pk} Questions</span>
                              <p className="text-lg font-extrabold text-neb-400 mt-1">{q.total} total</p>
                              <p className="text-[11px] text-gray-400 mt-1">
                                Today: {q.today} · Week: {q.week} · Month: {q.month}
                              </p>
                            </div>
                          );
                        })}
                      </div>

                      <div className="bg-dark-900/40 border border-dark-800 p-4 rounded-xl">
                        <h4 className="text-xs font-bold text-gray-300 uppercase mb-3">Per-Lab Time</h4>
                        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-xs">
                          {Object.entries(userActivityData.performance.by_lab || {}).map(([lab, st]: [string, any]) => (
                            <div key={lab} className="bg-dark-950 border border-dark-800 rounded-lg p-2.5">
                              <span className="font-bold text-white uppercase">{lab}</span>
                              <p className="text-emerald-400 font-bold mt-1">
                                {Math.floor((st.all_time_seconds || 0) / 60)}m total
                              </p>
                              <p className="text-[10px] text-gray-500">
                                Today: {Math.floor((st.today_seconds || 0) / 60)}m · Mo: {Math.floor((st.month_seconds || 0) / 60)}m
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="bg-dark-900/40 border border-dark-800 p-4 rounded-xl">
                        <h4 className="text-xs font-bold text-gray-300 uppercase mb-2">Recent Activity</h4>
                        <div className="space-y-1.5 max-h-48 overflow-y-auto text-xs">
                          {(userActivityData.performance.recent_activities || []).map((a: any, i: number) => (
                            <div key={i} className="flex justify-between bg-dark-950 px-3 py-2 rounded-lg border border-dark-800">
                              <span className="text-gray-200">{a.date} · {a.last_action || a.area_label}</span>
                              <span className="text-neb-400 font-semibold">{Math.floor((a.seconds_spent || 0) / 60)}m {a.seconds_spent % 60}s</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-dark-900 border-t border-dark-800 flex items-center justify-end">
              <button
                onClick={() => setActivityModalUser(null)}
                className="px-4 py-2 bg-dark-800 hover:bg-dark-700 text-white rounded-lg text-xs font-semibold transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── JSON Course Editor Modal ── */}

      {isJsonModalOpen && (
        <div className="fixed inset-0 z-[9999] flex items-start justify-center p-4 pt-12 bg-dark-950/80 backdrop-blur-sm animate-in fade-in duration-200 overflow-y-auto">
          <div className="w-full max-w-3xl bg-dark-900 border border-dark-800 rounded-2xl shadow-2xl flex flex-col">
            <div className="flex items-center justify-between p-5 border-b border-dark-800">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Code2 className="h-4 w-4 text-neb-400" /> Edit Course JSON Structure
                </h3>
                <p className="text-xs text-gray-500 mt-0.5">Edit the full course structure including modules, lessons, sections, exercises, and exam.</p>
              </div>
              <button onClick={() => setIsJsonModalOpen(false)} className="p-1.5 rounded-lg text-gray-500 hover:text-white hover:bg-dark-800 transition">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5 flex-1">
              {isFetchingJson ? (
                <div className="flex items-center justify-center py-16">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-neb-500" />
                </div>
              ) : (
                <textarea
                  value={jsonValue}
                  onChange={(e) => setJsonValue(e.target.value)}
                  className="w-full h-[55vh] bg-dark-950 border border-dark-800 rounded-xl p-4 text-xs font-mono text-gray-200 resize-none focus:outline-none focus:border-neb-600 transition"
                  spellCheck={false}
                  placeholder="Loading course JSON..."
                />
              )}
            </div>

            <div className="flex items-center justify-between gap-3 p-5 border-t border-dark-800">
              <p className="text-[10px] text-gray-600 flex items-center gap-1">
                <AlertCircle className="h-3 w-3" /> Saving will replace ALL modules, lessons, sections, exercises, and exam.
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setIsJsonModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-xs font-bold text-gray-400 hover:text-white bg-transparent border border-dark-800 hover:bg-dark-900 transition"
                >
                  Cancel
                </button>
                <Button
                  onClick={handleSaveCourseJson}
                  isLoading={isSavingJson}
                  disabled={isFetchingJson || !jsonValue}
                  className="bg-neb-600 hover:bg-neb-500 text-xs py-2 px-5"
                >
                  Save JSON
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Content Item Edit Modal ── */}
      {editItem && (() => {
        const isLesson = editItem.type === 'lesson';
        const isModule = editItem.type === 'module';
        const isSection = editItem.type === 'section';
        const handleSaveEdit = async () => {
          setIsSavingEdit(true);
          try {
            if (isModule) await courseService.updateAdminModule(editItem.data.id, editForm);
            else if (isLesson) await courseService.updateAdminLesson(editItem.data.id, editForm);
            else await courseService.updateAdminSection(editItem.data.id, editForm);
            toast.success(`${editItem.type} updated!`);
            setEditItem(null);
            // Reload course content
            if (contentCourse) {
              const { data } = await courseService.getCourse(contentCourse.id);
              setContentCourse(data);
            }
          } catch (e: any) {
            toast.error(e?.response?.data?.detail || 'Update failed');
          } finally { setIsSavingEdit(false); }
        };
        return (
          <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 lg:p-6 bg-dark-950/85 backdrop-blur-md overflow-y-auto">
            <div className="w-full max-w-2xl lg:max-w-6xl xl:max-w-7xl bg-dark-900 border border-dark-800 rounded-2xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
              {/* Modal Header */}
              <div className="flex items-center justify-between px-6 py-4 border-b border-dark-800 shrink-0 bg-dark-950/40">
                <h3 className="text-sm font-bold text-white capitalize flex items-center gap-2">
                  <Edit className="h-4 w-4 text-neb-400" /> Edit {editItem.type}: <span className="text-neb-300">{editItem.data.title}</span>
                </h3>
                <button onClick={() => setEditItem(null)} className="p-1.5 rounded-lg text-gray-500 hover:text-white hover:bg-dark-800 transition">
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Modal Body: Split view on Desktop */}
              <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-dark-800">
                {/* Left Column: Form Editor */}
                <div className={`p-6 flex flex-col gap-4.5 ${isLesson || isSection ? 'lg:col-span-6' : 'lg:col-span-12 max-w-2xl mx-auto w-full'}`}>
                  {/* Title */}
                  <div>
                    <label className="text-[10px] uppercase font-bold text-gray-400 tracking-wider mb-1.5 block">Title</label>
                    <input
                      value={editForm.title || ''}
                      onChange={e => setEditForm(f => ({ ...f, title: e.target.value }))}
                      className="w-full bg-dark-950 border border-dark-800 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-neb-600 transition"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    {/* Order */}
                    <div>
                      <label className="text-[10px] uppercase font-bold text-gray-400 tracking-wider mb-1.5 block">Order Index</label>
                      <input type="number"
                        value={editForm.order ?? 0}
                        onChange={e => setEditForm(f => ({ ...f, order: Number(e.target.value) }))}
                        className="w-full bg-dark-950 border border-dark-800 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-neb-600 transition"
                      />
                    </div>

                    {/* Lesson type */}
                    {isLesson && (
                      <div>
                        <label className="text-[10px] uppercase font-bold text-gray-400 tracking-wider mb-1.5 block">Lesson Type</label>
                        <select
                          value={editForm.lesson_type || 'text'}
                          onChange={e => setEditForm(f => ({ ...f, lesson_type: e.target.value }))}
                          className="w-full bg-dark-950 border border-dark-800 text-gray-200 text-sm rounded-xl px-3.5 py-2 focus:outline-none focus:border-neb-600 transition"
                        >
                          <option value="text">Text</option>
                          <option value="video">Video</option>
                          <option value="mixed">Mixed</option>
                        </select>
                      </div>
                    )}
                  </div>

                  {/* Video URL */}
                  {isLesson && (
                    <div>
                      <label className="text-[10px] uppercase font-bold text-gray-400 tracking-wider mb-1.5 block">Video URL (YouTube)</label>
                      <input
                        value={editForm.video_url || ''}
                        onChange={e => setEditForm(f => ({ ...f, video_url: e.target.value }))}
                        placeholder="https://www.youtube.com/watch?v=..."
                        className="w-full bg-dark-950 border border-dark-800 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-neb-600 transition"
                      />
                    </div>
                  )}

                  {/* Raw content textarea */}
                  {(isLesson || isSection) && (
                    <div className="flex-1 flex flex-col min-h-[280px]">
                      <label className="text-[10px] uppercase font-bold text-gray-400 tracking-wider mb-1.5 flex items-center justify-between">
                        <span>Content <span className="text-neb-400 font-normal normal-case">(Markdown & KaTeX $E=mc^2$)</span></span>
                        <span className="text-[10px] text-gray-500 font-mono">{(editForm.content || '').length} chars</span>
                      </label>
                      <textarea
                        value={editForm.content || ''}
                        onChange={e => setEditForm(f => ({ ...f, content: e.target.value }))}
                        className="w-full flex-1 min-h-[260px] bg-dark-950 border border-dark-800 rounded-xl p-4 text-xs font-mono text-gray-200 resize-y focus:outline-none focus:border-neb-600 transition leading-relaxed"
                        spellCheck={false}
                        placeholder="Write Markdown here..."
                      />
                    </div>
                  )}
                </div>

                {/* Right Column: Live Preview (Desktop) */}
                {(isLesson || isSection) && (
                  <div className="lg:col-span-6 p-6 bg-dark-950/50 flex flex-col gap-3 min-h-[400px]">
                    <div className="flex items-center justify-between pb-2 border-b border-dark-800/80">
                      <span className="text-xs font-bold uppercase tracking-wider text-neb-400 flex items-center gap-1.5">
                        <Eye className="h-4 w-4" /> Live Render Preview
                      </span>
                      <span className="text-[10px] px-2 py-0.5 rounded bg-neb-950 border border-neb-800 text-neb-300 font-mono">
                        Auto-syncing
                      </span>
                    </div>

                    <div className="flex-1 bg-dark-950 border border-dark-800 rounded-xl p-5 overflow-y-auto max-h-[550px] space-y-4">
                      {editForm.title && (
                        <h2 className="text-xl font-extrabold text-white border-b border-dark-800 pb-2">
                          {editForm.title}
                        </h2>
                      )}

                      {editForm.video_url && (
                        <div className="aspect-video w-full rounded-xl bg-black overflow-hidden border border-dark-800 flex items-center justify-center">
                          <iframe
                            src={editForm.video_url.replace('watch?v=', 'embed/')}
                            className="w-full h-full"
                            allowFullScreen
                          />
                        </div>
                      )}

                      {editForm.content ? (
                        <div className="prose prose-invert prose-sm max-w-none text-gray-200 leading-relaxed space-y-3">
                          <ReactMarkdown remarkPlugins={[remarkMath, remarkGfm]} rehypePlugins={[rehypeKatex, rehypeRaw]}>
                            {editForm.content}
                          </ReactMarkdown>
                        </div>
                      ) : (
                        <div className="h-48 flex flex-col items-center justify-center text-gray-600 text-xs italic">
                          <FileText className="h-8 w-8 text-gray-700 mb-2" />
                          Start typing in the content editor on the left to view real-time rendered preview here.
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Modal Footer */}
              <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-dark-800 shrink-0 bg-dark-950/40">
                <button onClick={() => setEditItem(null)} className="px-4 py-2 rounded-lg text-xs font-bold text-gray-400 hover:text-white border border-dark-800 hover:bg-dark-900 transition">
                  Cancel
                </button>
                <Button onClick={handleSaveEdit} isLoading={isSavingEdit} className="bg-neb-600 hover:bg-neb-500 text-xs py-2 px-5">
                  Save Changes
                </Button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ── Add Item Modal ── */}
      {addItem && (() => {
        const handleAdd = async () => {
          setIsAddingItem(true);
          try {
            if (addItem.type === 'module') {
              await courseService.createAdminModule({ ...addForm, course: addItem.courseId, order: Number(addForm.order ?? 0) });
            } else if (addItem.type === 'lesson') {
              await courseService.createAdminLesson({ ...addForm, module: addItem.parentId, order: Number(addForm.order ?? 0), lesson_type: addForm.lesson_type || 'text' });
            } else {
              await courseService.createAdminSection({ ...addForm, lesson: addItem.parentId, order: Number(addForm.order ?? 0) });
            }
            toast.success(`${addItem.type} created!`);
            setAddItem(null);
            setAddForm({});
            if (contentCourse) {
              const { data } = await courseService.getCourse(contentCourse.id);
              setContentCourse(data);
            }
          } catch (e: any) {
            toast.error(e?.response?.data?.detail || 'Create failed');
          } finally { setIsAddingItem(false); }
        };
        return (
          <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-dark-950/80 backdrop-blur-sm">
            <div className="w-full max-w-md bg-dark-900 border border-dark-800 rounded-2xl shadow-2xl">
              <div className="flex items-center justify-between p-5 border-b border-dark-800">
                <h3 className="text-sm font-bold text-white capitalize flex items-center gap-2">
                  <Plus className="h-4 w-4 text-neb-400" /> New {addItem.type}
                </h3>
                <button onClick={() => { setAddItem(null); setAddForm({}); }} className="p-1.5 rounded-lg text-gray-500 hover:text-white hover:bg-dark-800 transition">
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="p-5 flex flex-col gap-4">
                <div>
                  <label className="text-[10px] uppercase font-bold text-gray-500 tracking-wider mb-1.5 block">Title</label>
                  <input value={addForm.title || ''} onChange={e => setAddForm(f => ({ ...f, title: e.target.value }))}
                    className="w-full bg-dark-950 border border-dark-800 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-neb-600" />
                </div>
                <div>
                  <label className="text-[10px] uppercase font-bold text-gray-500 tracking-wider mb-1.5 block">Order</label>
                  <input type="number" value={addForm.order ?? 0} onChange={e => setAddForm(f => ({ ...f, order: e.target.value }))}
                    className="w-32 bg-dark-950 border border-dark-800 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-neb-600" />
                </div>
                {addItem.type === 'lesson' && (
                  <div>
                    <label className="text-[10px] uppercase font-bold text-gray-500 tracking-wider mb-1.5 block">Type</label>
                    <select value={addForm.lesson_type || 'text'} onChange={e => setAddForm(f => ({ ...f, lesson_type: e.target.value }))}
                      className="bg-dark-950 border border-dark-800 text-gray-200 text-sm rounded-xl px-3 py-2 focus:outline-none focus:border-neb-600">
                      <option value="text">Text</option><option value="video">Video</option><option value="mixed">Mixed</option>
                    </select>
                  </div>
                )}
              </div>
              <div className="flex items-center justify-end gap-3 p-5 border-t border-dark-800">
                <button onClick={() => { setAddItem(null); setAddForm({}); }} className="px-4 py-2 rounded-lg text-xs font-bold text-gray-400 hover:text-white border border-dark-800 hover:bg-dark-900 transition">Cancel</button>
                <Button onClick={handleAdd} isLoading={isAddingItem} disabled={!addForm.title} className="bg-neb-600 hover:bg-neb-500 text-xs py-2 px-5">Create</Button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ── Delete Confirm Modal ── */}
      {deleteConfirm && (() => {
        const handleDelete = async () => {
          setIsDeletingItem(true);
          try {
            if (deleteConfirm.type === 'module') await courseService.deleteAdminModule(deleteConfirm.id);
            else if (deleteConfirm.type === 'lesson') await courseService.deleteAdminLesson(deleteConfirm.id);
            else await courseService.deleteAdminSection(deleteConfirm.id);
            toast.success(`${deleteConfirm.type} deleted`);
            setDeleteConfirm(null);
            if (contentCourse) {
              const { data } = await courseService.getCourse(contentCourse.id);
              setContentCourse(data);
            }
          } catch (e: any) {
            toast.error(e?.response?.data?.detail || 'Delete failed');
          } finally { setIsDeletingItem(false); }
        };
        return (
          <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-dark-950/80 backdrop-blur-sm">
            <div className="w-full max-w-sm bg-dark-900 border border-red-900/30 rounded-2xl shadow-2xl p-6 text-center">
              <Trash2 className="h-10 w-10 text-red-400 mx-auto mb-3" />
              <h3 className="text-base font-bold text-white mb-1">Delete {deleteConfirm.type}?</h3>
              <p className="text-xs text-gray-400 mb-6">This will permanently remove this {deleteConfirm.type} and all its nested content. This action cannot be undone.</p>
              <div className="flex items-center justify-center gap-3">
                <button onClick={() => setDeleteConfirm(null)} className="px-5 py-2 rounded-lg text-xs font-bold text-gray-400 hover:text-white border border-dark-800 hover:bg-dark-900 transition">Cancel</button>
                <Button onClick={handleDelete} isLoading={isDeletingItem} className="bg-red-700 hover:bg-red-600 text-xs py-2 px-5">Delete</Button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ── Granular JSON Import Modal ── */}
      {isImportModalOpen && importTarget && (
        <div className="fixed inset-0 z-[9999] flex items-start justify-center p-4 pt-12 bg-dark-950/80 backdrop-blur-sm overflow-y-auto animate-in fade-in duration-200">
          <div className="w-full max-w-2xl bg-dark-900 border border-dark-800 rounded-2xl shadow-2xl flex flex-col">
            <div className="flex items-center justify-between p-5 border-b border-dark-800">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Upload className="h-4 w-4 text-neb-400" /> Import {importTarget.type === 'module' ? 'Module' : 'Lesson'} JSON
                </h3>
                <p className="text-xs text-gray-500 mt-0.5">Paste or upload a valid JSON template for this {importTarget.type}.</p>
              </div>
              <button onClick={() => { setIsImportModalOpen(false); setImportJsonText(''); }} className="p-1.5 rounded-lg text-gray-500 hover:text-white hover:bg-dark-800 transition">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5 flex-1 flex flex-col gap-4">
              <textarea
                value={importJsonText}
                onChange={(e) => setImportJsonText(e.target.value)}
                className="w-full h-[40vh] bg-dark-950 border border-dark-800 rounded-xl p-4 text-xs font-mono text-gray-205 resize-none focus:outline-none focus:border-neb-600 transition"
                spellCheck={false}
                placeholder={`Paste ${importTarget.type} JSON structure here...`}
              />
              <div className="flex items-center justify-between gap-3 border-t border-dark-850 pt-4">
                <p className="text-[10px] text-gray-600 flex items-center gap-1">
                  <AlertCircle className="h-3 w-3" /> Will append as a new {importTarget.type} in this hierarchy.
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => { setIsImportModalOpen(false); setImportJsonText(''); }}
                    className="px-4 py-2 rounded-lg text-xs font-bold text-gray-400 hover:text-white bg-transparent border border-dark-800 hover:bg-dark-900 transition"
                  >
                    Cancel
                  </button>
                  <Button
                    onClick={handleSaveImportJson}
                    isLoading={isSavingImportJson}
                    disabled={!importJsonText.trim()}
                    className="bg-neb-600 hover:bg-neb-500 text-xs py-2 px-5"
                  >
                    Import JSON
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Content Preview Modal ── */}
      {previewItem && (() => {
        const isModule = previewItem.type === 'module';
        const isLesson = previewItem.type === 'lesson';
        return (
          <div className="fixed inset-0 z-[9999] flex items-start justify-center p-4 pt-12 bg-dark-950/80 backdrop-blur-sm overflow-y-auto animate-in fade-in duration-200">
            <div className="w-full max-w-3xl bg-dark-900 border border-dark-800 rounded-2xl shadow-2xl flex flex-col">
              <div className="flex items-center justify-between p-5 border-b border-dark-800">
                <div>
                  <span className="text-[9px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-dark-950 text-neb-400 border border-dark-850">
                    {previewItem.type} Preview
                  </span>
                  <h3 className="text-base font-bold text-white mt-1.5">
                    {previewItem.data.title}
                  </h3>
                </div>
                <button onClick={() => setPreviewItem(null)} className="p-1.5 rounded-lg text-gray-500 hover:text-white hover:bg-dark-800 transition">
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="p-5 overflow-y-auto max-h-[70vh] flex flex-col gap-5">
                {isModule && (
                  <div className="flex flex-col gap-4">
                    <p className="text-xs text-gray-455 italic">Showing outline of lessons under this module:</p>
                    {(previewItem.data.lessons || []).length === 0 ? (
                      <p className="text-gray-500 text-xs italic">No lessons in this module.</p>
                    ) : (
                      <div className="flex flex-col gap-3">
                        {(previewItem.data.lessons || []).map((l: any, idx: number) => (
                          <div key={l.id} className="p-4 bg-dark-950 border border-dark-850 rounded-xl">
                            <h4 className="text-sm font-bold text-white mb-2">Lesson {idx + 1}: {l.title}</h4>
                            <div className="flex items-center gap-2 mb-3">
                              <span className="text-[9px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-dark-800 text-gray-400">
                                {l.lesson_type || 'text'}
                              </span>
                            </div>
                            {l.content && (
                              <div className="prose prose-invert prose-xs max-w-none line-clamp-3 overflow-hidden text-gray-400">
                                <ReactMarkdown remarkPlugins={[remarkMath, remarkGfm]} rehypePlugins={[rehypeKatex]}>
                                  {l.content}
                                </ReactMarkdown>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {isLesson && (
                  <div className="flex flex-col gap-5">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-dark-950 text-gray-400">
                        Type: {previewItem.data.lesson_type || 'text'}
                      </span>
                      {previewItem.data.video_url && (
                        <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded bg-red-950/40 text-red-400 border border-red-900/30">
                          Has Video
                        </span>
                      )}
                    </div>

                    {previewItem.data.video_url && (() => {
                      const videoId = previewItem.data.video_url.match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([^&?/]+)/)?.[1];
                      if (videoId) {
                        return (
                          <div className="w-full aspect-video rounded-xl overflow-hidden border border-dark-800 shadow-2xl bg-black">
                            <iframe
                              src={`https://www.youtube.com/embed/${videoId}?rel=0&modestbranding=1`}
                              className="w-full h-full"
                              allowFullScreen
                              title="Preview Video Player"
                            />
                          </div>
                        );
                      }
                      return null;
                    })()}

                    {previewItem.data.content && (
                      <div className="p-4 bg-dark-950 border border-dark-850 rounded-xl">
                        <p className="text-[10px] text-gray-500 mb-3 font-semibold uppercase tracking-wider">Lesson Content Rendering:</p>
                        <div className="prose prose-invert prose-sm max-w-none text-gray-300 leading-relaxed
                          prose-headings:text-white prose-code:text-neb-400 prose-code:bg-dark-900 prose-code:rounded prose-code:px-1
                          prose-pre:bg-dark-900 prose-pre:rounded-xl prose-pre:border prose-pre:border-dark-800 prose-pre:p-4">
                          <ReactMarkdown remarkPlugins={[remarkMath, remarkGfm]} rehypePlugins={[rehypeKatex, rehypeRaw]}>
                            {previewItem.data.content}
                          </ReactMarkdown>
                        </div>
                      </div>
                    )}

                    {/* Subsections list inside preview */}
                    {previewItem.data.sections && previewItem.data.sections.length > 0 && (
                      <div className="flex flex-col gap-3">
                        <p className="text-[10px] text-gray-500 font-semibold uppercase tracking-wider">Subsections:</p>
                        {previewItem.data.sections.map((sec: any, sIdx: number) => (
                          <div key={sec.id || sIdx} className="p-4 bg-dark-950 border border-dark-850 rounded-xl">
                            <h5 className="text-xs font-bold text-neb-400 mb-2">{sec.title}</h5>
                            <div className="prose prose-invert prose-xs max-w-none text-gray-400 leading-relaxed">
                              <ReactMarkdown remarkPlugins={[remarkMath, remarkGfm]} rehypePlugins={[rehypeKatex]}>
                                {sec.content}
                              </ReactMarkdown>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end p-5 border-t border-dark-800 bg-dark-950/30">
                <button
                  onClick={() => setPreviewItem(null)}
                  className="px-5 py-2 rounded-lg text-xs font-bold bg-neb-600 hover:bg-neb-500 text-white transition-all shadow-neb"
                >
                  Close Preview
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
