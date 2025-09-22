"use client"

import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Textarea } from "@/components/ui/textarea"
import {
  FileText,
  Upload,
  Search,
  Download,
  Eye,
  Edit,
  Trash2,
  Shield,
  AlertTriangle,
  CheckCircle,
  Clock,
  X,
  ArrowLeft,
  FileImage,
  FileSpreadsheet,
  File,
  ChevronLeft,
  ChevronRight,
  UserCheck,
  Lock,
  Unlock,
  ImageIcon,
  Save,
} from "lucide-react"
import Link from "next/link"
import { API_BASE_URL } from "@/lib/api-config"

export default function DocumentManagement() {
  const [documentsPage, setDocumentsPage] = useState(1)
  const [verificationPage, setVerificationPage] = useState(1)
  const [categoryPage, setCategoryPage] = useState(1)
  const [expiryPage, setExpiryPage] = useState(1)

  const documentsPerPage = 10
  const verificationPerPage = 5
  const categoryPerPage = 5
  const expiryPerPage = 10

  const [searchQuery, setSearchQuery] = useState("")
  const [selectedCategory, setSelectedCategory] = useState("all")
  const [selectedEmployee, setSelectedEmployee] = useState("all")
  const [showUploadDialog, setShowUploadDialog] = useState(false)
  const [showViewDialog, setShowViewDialog] = useState(false)
  const [showEditDialog, setShowEditDialog] = useState(false)
  const [selectedDocument, setSelectedDocument] = useState<any>(null)
  const [showVerificationDialog, setShowVerificationDialog] = useState(false)
  const [verificationForm, setVerificationForm] = useState({
    verifier: "",
    category: "",
    description: "",
    status: "verified",
    notes: "",
  })
  const [uploadForm, setUploadForm] = useState({
    employeeId: "",
    category: "",
    name: "",
    description: "",
    expiryDate: "",
    accessLevel: "",
  })
  const [uploadFile, setUploadFile] = useState<File | null>(null)

  const [showCategoryDialog, setShowCategoryDialog] = useState(false)
  const [categoryForm, setCategoryForm] = useState({
    name: "",
    description: "",
  })

  const [permissions, setPermissions] = useState<{ id: string; name: string }[]>([])

  // Document categories (fetched from backend)
  const [categories, setCategories] = useState<{ id: string; name: string; icon: any; color: string }[]>([])

  // Employees (fetched from backend)
  const [employees, setEmployees] = useState<{ id: number; name: string; department?: string }[]>([])

  const [documents, setDocuments] = useState<any[]>([])

  const getFileIcon = (type: string) => {
    switch (type) {
      case "pdf":
        return <FileText className="h-5 w-5 text-red-600" />
      case "image":
        return <FileImage className="h-5 w-5 text-green-600" />
      case "spreadsheet":
        return <FileSpreadsheet className="h-5 w-5 text-blue-600" />
      default:
        return <File className="h-5 w-5 text-gray-600" />
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "active":
        return "bg-green-100 text-green-800"
      case "expiring-soon":
        return "bg-yellow-100 text-yellow-800"
      case "expired":
        return "bg-red-100 text-red-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const getVerificationStatusColor = (status: string) => {
    switch (status) {
      case "verified":
        return "bg-green-100 text-green-800"
      case "pending":
        return "bg-yellow-100 text-yellow-800"
      case "rejected":
        return "bg-red-100 text-red-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const getVerificationStatusIcon = (status: string) => {
    switch (status) {
      case "verified":
        return <UserCheck className="h-3 w-3 mr-1" />
      case "pending":
        return <Clock className="h-3 w-3 mr-1" />
      case "rejected":
        return <AlertTriangle className="h-3 w-3 mr-1" />
      default:
        return <Shield className="h-3 w-3 mr-1" />
    }
  }

  const getAccessLevelIcon = (level: string) => {
    switch (level) {
      case "hr-only":
        return <Lock className="h-4 w-4 text-red-600" />
      case "manager-only":
        return <Lock className="h-4 w-4 text-orange-600" />
      case "public":
        return <Unlock className="h-4 w-4 text-green-600" />
      default:
        return <Lock className="h-4 w-4 text-gray-600" />
    }
  }

  const formatDate = (date: string | number | Date) => {
    const d = new Date(date)
    if (isNaN(d.getTime())) return ""
    return new Intl.DateTimeFormat("en-CA").format(d)
  }

  const getAccessLevelName = (levelId: string | number) => {
    if (!levelId) return ""
    const idStr = String(levelId)
    const p = permissions.find((x) => String(x.id) === idStr)
    return p ? p.name : idStr
  }

  const resolveVerifiedByName = (idOrName: any) => {
    if (!idOrName && idOrName !== 0) return ""
    if (typeof idOrName === "string" && isNaN(Number(idOrName))) return idOrName
    const idNum = Number(idOrName)
    const emp = employees.find((e) => Number(e.id) === idNum)
    return emp ? emp.name : String(idOrName)
  }

  const handleAddCategory = async () => {
    if (!categoryForm.name.trim()) return
    try {
      const companyId = getEmployerId()
      const url = `${API_BASE_URL}/document-categories${companyId ? `?company_id=${encodeURIComponent(companyId)}` : ""}`
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ name: categoryForm.name, description: categoryForm.description }),
      })
      const json = await res.json()
      if (json && json.success) {
        const newCat = {
          id: (json.data?.slug as string) || categoryForm.name.toLowerCase().replace(/\s+/g, "-"),
          name: categoryForm.name,
          icon: FileText,
          color: "bg-gray-100 text-gray-800",
        }
        setCategories((prev) => [...prev, newCat])
        setShowCategoryDialog(false)
        setCategoryForm({ name: "", description: "" })
        // Pre-select in upload form
        setUploadForm((f) => ({ ...f, category: newCat.id }))
      }
    } catch (e) {
      // noop
    }
  }

  function getEmployerId() {
    if (typeof document === "undefined") return ""
    const match = document.cookie.match(/(?:^|;\s*)employer_id=([^;]+)/)
    return match ? decodeURIComponent(match[1]) : ""
  }

  async function fetchCategories() {
    try {
      const companyId = getEmployerId()
      const url = `${API_BASE_URL}/document-categories${companyId ? `?company_id=${encodeURIComponent(companyId)}` : ""}`
      const res = await fetch(url, { credentials: "include" })
      const json = await res.json()
      if (json && json.success && Array.isArray(json.data)) {
        const mapped = json.data.map((row: any) => ({
          id: row.slug,
          name: row.name,
          icon: FileText,
          color: "bg-gray-100 text-gray-800",
        }))
        setCategories(mapped)
      }
    } catch (e) {
      // ignore
    }
  }

  useEffect(() => {
    fetchCategories()
    ;(async () => {
      try {
        const companyId = getEmployerId()
        const url = `${API_BASE_URL}/company-employees${companyId ? `?company_id=${encodeURIComponent(companyId)}` : ""}`
        const res = await fetch(url, { credentials: "include" })
        const json = await res.json()
        if (json && json.success && Array.isArray(json.data)) {
          const mapped = json.data.map((r: any) => ({ id: Number(r.id), name: r.emp_name || r.name, department: r.department || r.designation }))
          setEmployees(mapped)
        }
      } catch (e) {
        // ignore
      }
    })()
    ;(async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/document-permissions`, { credentials: "include" })
        const json = await res.json()
        if (json && json.success && Array.isArray(json.data)) {
          const mapped = json.data.map((r: any) => ({ id: String(r.id), name: r.name }))
          setPermissions(mapped)
          if (!uploadForm.accessLevel && mapped[0]) setUploadForm((f) => ({ ...f, accessLevel: mapped[0].id }))
        }
      } catch (e) {
        // ignore
      }
    })()
    ;(async () => {
      try {
        const companyId = getEmployerId()
        const url = `${API_BASE_URL}/documents${companyId ? `?company_id=${encodeURIComponent(companyId)}` : ""}`
        const res = await fetch(url, { credentials: "include" })
        const json = await res.json()
        if (json && json.success && Array.isArray(json.data)) {
          setDocuments(json.data)
        }
      } catch (e) {
        // ignore
      }
    })()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleUploadDocument = async () => {
    const selectedEmployeeId = Number.parseInt(uploadForm.employeeId)
    if (!uploadFile) return
    try {
      const form = new FormData()
      form.append("employee_id", String(selectedEmployeeId))
      form.append("category_slug", uploadForm.category)
      form.append("name", uploadForm.name || uploadFile.name)
      form.append("description", uploadForm.description)
      if (uploadForm.expiryDate) form.append("expiry_date", uploadForm.expiryDate)
      form.append("access_level", uploadForm.accessLevel)
      form.append("file", uploadFile)

      const companyId = getEmployerId()
      const url = `${API_BASE_URL}/documents${companyId ? `?company_id=${encodeURIComponent(companyId)}` : ""}`
      const res = await fetch(url, { method: "POST", body: form, credentials: "include" })
      const json = await res.json()
      if (json && json.success) {
        const detectedType = (() => {
          const name = uploadFile.name.toLowerCase()
          if (name.endsWith(".pdf")) return "pdf"
          if (name.endsWith(".png") || name.endsWith(".jpg") || name.endsWith(".jpeg")) return "image"
          if (name.endsWith(".xls") || name.endsWith(".xlsx") || name.endsWith(".csv")) return "spreadsheet"
          return "pdf"
        })()
        const computedSize = `${(uploadFile.size / (1024 * 1024)).toFixed(1)} MB`
        const newDocument = {
          id: json.data?.id || documents.length + 1,
          name: uploadForm.name || uploadFile.name,
          category: uploadForm.category,
          employeeId: selectedEmployeeId,
          employeeName: employees.find((emp) => emp.id === selectedEmployeeId)?.name || "",
          uploadDate: new Date().toISOString().split("T")[0],
          expiryDate: uploadForm.expiryDate || null,
          size: computedSize,
          type: detectedType,
          accessLevel: uploadForm.accessLevel,
          status: "active",
          uploadedBy: "HR Admin",
          description: uploadForm.description,
          verificationStatus: "pending",
          verifiedBy: null,
          verifiedDate: null,
          verificationNotes: null,
          fileUrl: json.data?.file_url || "",
          file: null,
        }
        setDocuments([...documents, newDocument])
        setShowUploadDialog(false)
        setUploadForm({ employeeId: "", category: "", name: "", description: "", expiryDate: "", accessLevel: "hr-only" })
        setUploadFile(null)
      }
    } catch (e) {
      // ignore
    }
  }

  const handleUpdateDocument = () => {
    const updatedDoc = { ...selectedDocument }
    if (selectedDocument.newFile) {
      updatedDoc.file = selectedDocument.newFile
      updatedDoc.size = `${(selectedDocument.newFile.size / 1024).toFixed(1)} KB`
      updatedDoc.uploadDate = new Date().toLocaleDateString()
      delete updatedDoc.newFile
    }
    setDocuments(documents.map((doc) => (doc.id === selectedDocument.id ? updatedDoc : doc)))
    setShowEditDialog(false)
  }

  const handleVerifyDocument = () => {
    const updatedDocument = {
      ...selectedDocument,
      verificationStatus: "verified",
      verifiedBy: verificationForm.verifier,
      verifiedDate: new Date().toISOString().split("T")[0],
      verificationNotes: verificationForm.description,
    }

    setDocuments(documents.map((doc) => (doc.id === selectedDocument.id ? updatedDocument : doc)))
    setShowVerificationDialog(false)
    setVerificationForm({
      verifier: "",
      category: "",
      description: "",
      status: "verified",
      notes: "",
    })
  }

  const handleRejectDocument = () => {
    const updatedDocument = {
      ...selectedDocument,
      verificationStatus: "rejected",
      verifiedBy: verificationForm.verifier,
      verifiedDate: new Date().toISOString().split("T")[0],
      verificationNotes: verificationForm.description,
    }

    setDocuments(documents.map((doc) => (doc.id === selectedDocument.id ? updatedDocument : doc)))
    setShowVerificationDialog(false)
    setVerificationForm({
      verifier: "",
      category: "",
      description: "",
      status: "rejected",
      notes: "",
    })
  }

  const handleDeleteDocument = (documentId: number) => {
    setDocuments(documents.filter((doc) => doc.id !== documentId))
  }

  const handleRemoveByCategory = (categoryId: string) => {
    setDocuments(documents.filter((doc) => doc.category !== categoryId))
  }

  const filteredDocuments = documents.filter((doc) => {
    const matchesCategory = selectedCategory === "all" || doc.category === selectedCategory
    const matchesEmployee = selectedEmployee === "all" || doc.employeeId.toString() === selectedEmployee
    const matchesSearch =
      doc.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      doc.employeeName.toLowerCase().includes(searchQuery.toLowerCase())
    return matchesCategory && matchesEmployee && matchesSearch
  })

  const totalDocumentsPages = Math.ceil(filteredDocuments.length / documentsPerPage)
  const paginatedDocuments = filteredDocuments.slice(
    (documentsPage - 1) * documentsPerPage,
    documentsPage * documentsPerPage,
  )

  const pendingDocuments = documents.filter((doc) => doc.verificationStatus === "pending")
  const totalVerificationPages = Math.ceil(pendingDocuments.length / verificationPerPage)
  const paginatedPendingDocuments = pendingDocuments.slice(
    (verificationPage - 1) * verificationPerPage,
    verificationPage * verificationPerPage,
  )

  const documentsByCategory = categories
    .map((category) => ({
      ...category,
      documents: documents.filter((doc) => doc.category === category.id),
    }))
    .filter((category) => category.documents.length > 0)

  const totalCategoryPages = Math.ceil(documentsByCategory.length / categoryPerPage)
  const paginatedCategoryDocuments = documentsByCategory.slice(
    (categoryPage - 1) * categoryPerPage,
    categoryPage * categoryPerPage,
  )

  const expiringDocuments = documents.filter((doc) => doc.status === "expiring-soon")
  const totalExpiryPages = Math.ceil(expiringDocuments.length / expiryPerPage)
  const paginatedExpiringDocuments = expiringDocuments.slice(
    (expiryPage - 1) * expiryPerPage,
    expiryPage * expiryPerPage,
  )

  const PaginationControls: React.FC<{
    currentPage: number
    totalPages: number
    onPageChange: (page: number) => void
    label: string
  }> = ({ currentPage, totalPages, onPageChange, label }) => (
    <div className="flex items-center justify-between mt-4">
      <p className="text-sm text-gray-600">
        Page {currentPage} of {totalPages}
      </p>
      <div className="flex space-x-2">
        <Button variant="outline" size="sm" onClick={() => onPageChange(currentPage - 1)} disabled={currentPage === 1}>
          <ChevronLeft className="h-4 w-4 mr-1" />
          Previous
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage === totalPages}
        >
          Next
          <ChevronRight className="h-4 w-4 ml-1" />
        </Button>
      </div>
    </div>
  )

  const totalDocuments = documents.length
  const expiringSoon = documents.filter((doc) => doc.status === "expiring-soon").length
  const hrOnlyDocs = documents.filter((doc) => doc.accessLevel === "hr-only").length
  const totalSize = documents.reduce((sum, doc) => sum + Number.parseFloat(doc.size), 0)
  const pendingVerification = documents.filter((doc) => doc.verificationStatus === "pending").length
  const verifiedDocs = documents.filter((doc) => doc.verificationStatus === "verified").length

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-emerald-600 to-green-600 rounded-2xl p-6 text-white">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between">
          <div className="flex items-center space-x-4">
            <Link href="/employers/dashboard/employee-managment">
              <Button
                variant="secondary"
                size="sm"
                className="bg-white/20 hover:bg-white/30 text-white border-white/30"
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Employment
              </Button>
            </Link>
            <div>
              <h1 className="text-2xl font-bold mb-2">Document Management</h1>
              <p className="text-emerald-100">Manage employee documents and verification</p>
            </div>
          </div>
          <div className="mt-4 md:mt-0 flex space-x-3">
            <Button
              variant="secondary"
              className="bg-white/20 hover:bg-white/30 text-white border-white/30"
              onClick={() => setShowUploadDialog(true)}
            >
              <Upload className="h-4 w-4 mr-2" />
              Upload Document
            </Button>
            <Button
              variant="secondary"
              className="bg-white/20 hover:bg-white/30 text-white border-white/30"
              onClick={() => setShowCategoryDialog(true)}
            >
              <Upload className="h-4 w-4 mr-2" />
              Add Category
            </Button>
          </div>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="p-4">
            <div className="flex items-center space-x-3">
              <div className="p-2 rounded-lg bg-blue-100">
                <FileText className="h-6 w-6 text-blue-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">{totalDocuments}</p>
                <p className="text-sm text-gray-600">Total Documents</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="p-4">
            <div className="flex items-center space-x-3">
              <div className="p-2 rounded-lg bg-yellow-100">
                <AlertTriangle className="h-6 w-6 text-yellow-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">{expiringSoon}</p>
                <p className="text-sm text-gray-600">Expiring Soon</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="p-4">
            <div className="flex items-center space-x-3">
              <div className="p-2 rounded-lg bg-red-100">
                <Lock className="h-6 w-6 text-red-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">{hrOnlyDocs}</p>
                <p className="text-sm text-gray-600">Confidential</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="p-4">
            <div className="flex items-center space-x-3">
              <div className="p-2 rounded-lg bg-orange-100">
                <Clock className="h-6 w-6 text-orange-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">{pendingVerification}</p>
                <p className="text-sm text-gray-600">Pending Verification</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="p-4">
            <div className="flex items-center space-x-3">
              <div className="p-2 rounded-lg bg-green-100">
                <UserCheck className="h-6 w-6 text-green-600" />
              </div>
              <div>
                <p className="text-2xl font-bold text-gray-900">{verifiedDocs}</p>
                <p className="text-sm text-gray-600">Verified</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="documents" className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="documents">All Documents</TabsTrigger>
          <TabsTrigger value="verification">Document Verification</TabsTrigger>
          <TabsTrigger value="category">By Category</TabsTrigger>
          <TabsTrigger value="expiry">Expiry Tracking</TabsTrigger>
        </TabsList>

        <TabsContent value="documents" className="space-y-6">
          {/* Filters */}
          <Card>
            <CardContent className="p-4">
              <div className="flex flex-col md:flex-row md:items-center space-y-4 md:space-y-0 md:space-x-4">
                <div className="flex-1">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                    <Input
                      placeholder="Search documents or employees..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                </div>
                <div className="flex space-x-2">
                  <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                    <SelectTrigger className="w-40">
                      <SelectValue placeholder="Category" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Categories</SelectItem>
                      {categories.map((category) => (
                        <SelectItem key={category.id} value={category.id}>
                          {category.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Select value={selectedEmployee} onValueChange={setSelectedEmployee}>
                    <SelectTrigger className="w-40">
                      <SelectValue placeholder="Employee" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Employees</SelectItem>
                      {employees.map((employee) => (
                        <SelectItem key={employee.id} value={employee.id.toString()}>
                          {employee.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Documents Table */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <FileText className="h-5 w-5 text-indigo-600" />
                <span>Documents ({filteredDocuments.length})</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Document</TableHead>
                      <TableHead>Employee</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead>Upload Date</TableHead>
                      <TableHead>Expiry Date</TableHead>
                      <TableHead>Size</TableHead>
                      <TableHead>Access</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Verification</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginatedDocuments.map((document) => (
                      <TableRow key={document.id}>
                        <TableCell>
                          <div className="flex items-center space-x-3">
                            {getFileIcon(document.type)}
                            <div>
                              <p className="font-medium text-sm">{document.name}</p>
                              <p className="text-xs text-gray-500">by {document.uploadedBy}</p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center space-x-2">
                            <Avatar className="h-6 w-6">
                              <AvatarFallback className="bg-indigo-100 text-indigo-600 text-xs">
                                {document.employeeName
                                  .split(" ")
                                  .map((n: string) => n[0])
                                  .join("")}
                              </AvatarFallback>
                            </Avatar>
                            <span className="text-sm">{document.employeeName}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant="outline"
                            className={
                              categories.find((c) => c.id === document.category)?.color || "bg-gray-100 text-gray-800"
                            }
                          >
                            {categories.find((c) => c.id === document.category)?.name}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-sm">{formatDate(document.uploadDate)}</TableCell>
                        <TableCell className="text-sm">
                          {document.expiryDate ? formatDate(document.expiryDate as unknown as string) : "No expiry"}
                        </TableCell>
                        <TableCell className="text-sm">{document.size}</TableCell>
                        <TableCell>
                          <div className="flex items-center space-x-1">
                            {getAccessLevelIcon(document.accessLevel)}
                            <span className="text-xs capitalize">{document.accessLevel.replace("-", " ")}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className={getStatusColor(document.status)}>
                            {document.status === "expiring-soon" && <AlertTriangle className="h-3 w-3 mr-1" />}
                            {document.status === "active" && <CheckCircle className="h-3 w-3 mr-1" />}
                            <span className="capitalize">{document.status.replace("-", " ")}</span>
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className={getVerificationStatusColor(document.verificationStatus)}>
                            {getVerificationStatusIcon(document.verificationStatus)}
                            <span className="capitalize">{document.verificationStatus}</span>
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex space-x-1">
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-8 w-8 p-0 bg-transparent"
                              onClick={() => {
                                setSelectedDocument(document)
                                setShowViewDialog(true)
                              }}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button size="sm" variant="outline" className="h-8 w-8 p-0 bg-transparent" onClick={() => {
                              if (document.fileUrl) {
                                window.open(document.fileUrl, '_blank')
                              }
                            }}>
                              <Download className="h-4 w-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-8 w-8 p-0 bg-transparent"
                              onClick={() => {
                                setSelectedDocument({ ...document })
                                setShowEditDialog(true)
                              }}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="h-8 w-8 p-0 text-red-600 hover:bg-red-50 bg-transparent"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>Delete Document</AlertDialogTitle>
                                  <AlertDialogDescription>
                                    Are you sure you want to delete "{document.name}"? This action cannot be undone.
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                                  <AlertDialogAction onClick={async () => {
                                    try {
                                      const companyId = getEmployerId()
                                      const url = `${API_BASE_URL}/documents/${encodeURIComponent(document.id)}/delete${companyId ? `?company_id=${encodeURIComponent(companyId)}` : ""}`
                                      await fetch(url, { method: 'POST', credentials: 'include' })
                                      handleDeleteDocument(document.id)
                                    } catch (e) {}
                                  }}>Delete</AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              <PaginationControls
                currentPage={documentsPage}
                totalPages={totalDocumentsPages}
                onPageChange={setDocumentsPage}
                label="documents"
              />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="verification" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-gray-600">Pending Verification</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-orange-600">{pendingDocuments.length}</div>
                <p className="text-xs text-gray-500">Documents awaiting review</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-gray-600">Recently Verified</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-green-600">{verifiedDocs}</div>
                <p className="text-xs text-gray-500">Verified this month</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-medium text-gray-600">Rejected Documents</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-red-600">
                  {documents.filter((doc) => doc.verificationStatus === "rejected").length}
                </div>
                <p className="text-xs text-gray-500">Need resubmission</p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Clock className="h-5 w-5 text-orange-600" />
                <span>Pending Verification ({pendingDocuments.length})</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Document</TableHead>
                      <TableHead>Employee</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead>Upload Date</TableHead>
                      <TableHead>Preview</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginatedPendingDocuments.map((document) => (
                      <TableRow key={document.id}>
                        <TableCell>
                          <div className="flex items-center space-x-3">
                            {getFileIcon(document.type)}
                            <div>
                              <p className="font-medium text-sm">{document.name}</p>
                              <p className="text-xs text-gray-500">by {document.uploadedBy}</p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center space-x-2">
                            <Avatar className="h-6 w-6">
                              <AvatarFallback className="bg-indigo-100 text-indigo-600 text-xs">
                                {document.employeeName
                                  .split(" ")
                                  .map((n: string) => n[0])
                                  .join("")}
                              </AvatarFallback>
                            </Avatar>
                            <span className="text-sm">{document.employeeName}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant="outline"
                            className={
                              categories.find((c) => c.id === document.category)?.color || "bg-gray-100 text-gray-800"
                            }
                          >
                            {categories.find((c) => c.id === document.category)?.name}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-sm">{formatDate(document.uploadDate)}</TableCell>
                        <TableCell>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setSelectedDocument(document)
                              setShowViewDialog(true)
                            }}
                          >
                            <Eye className="h-4 w-4 mr-1" />
                            Preview
                          </Button>
                        </TableCell>
                        <TableCell>
                          <div className="flex space-x-2">
                            <Button
                              size="sm"
                              className="bg-green-600 hover:bg-green-700"
                              onClick={() => {
                                setSelectedDocument(document)
                                setVerificationForm({
                                  verifier: "",
                                  category: document.category,
                                  description: "",
                                  status: "verified",
                                  notes: "",
                                })
                                setShowVerificationDialog(true)
                              }}
                            >
                              <CheckCircle className="h-4 w-4 mr-1" />
                              Verify
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="text-red-600 hover:bg-red-50 bg-transparent"
                              onClick={() => {
                                setSelectedDocument(document)
                                setVerificationForm({
                                  verifier: "",
                                  category: document.category,
                                  description: "",
                                  status: "rejected",
                                  notes: "",
                                })
                                setShowVerificationDialog(true)
                              }}
                            >
                              <X className="h-4 w-4 mr-1" />
                              Reject
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              <PaginationControls
                currentPage={verificationPage}
                totalPages={totalVerificationPages}
                onPageChange={setVerificationPage}
                label="verification"
              />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="category" className="space-y-6">
          <div className="grid gap-6">
            {paginatedCategoryDocuments.map((category) => (
              <Card key={category.id}>
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <div
                        className={`w-3 h-3 rounded-full ${category.color.replace("text-", "bg-").replace("800", "500")}`}
                      />
                      <span>{category.name}</span>
                      <Badge variant="outline">{category.documents.length} documents</Badge>
                    </div>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="rounded-md border">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Document</TableHead>
                          <TableHead>Employee</TableHead>
                          <TableHead>Upload Date</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {category.documents.map((document) => (
                          <TableRow key={document.id}>
                            <TableCell>
                              <div className="flex items-center space-x-3">
                                {getFileIcon(document.type)}
                                <div>
                                  <p className="font-medium text-sm">{document.name}</p>
                                  <p className="text-xs text-gray-500">{document.size}</p>
                                </div>
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center space-x-2">
                                <Avatar className="h-6 w-6">
                                  <AvatarFallback className="bg-indigo-100 text-indigo-600 text-xs">
                                    {document.employeeName
                                      .split(" ")
                                      .map((n: string) => n[0])
                                      .join("")}
                                  </AvatarFallback>
                                </Avatar>
                                <span className="text-sm">{document.employeeName}</span>
                              </div>
                            </TableCell>
                            <TableCell className="text-sm">
                              {formatDate(document.uploadDate)}
                            </TableCell>
                            <TableCell>
                              <Badge variant="outline" className={getStatusColor(document.status)}>
                                {document.status === "expiring-soon" && <AlertTriangle className="h-3 w-3 mr-1" />}
                                {document.status === "active" && <CheckCircle className="h-3 w-3 mr-1" />}
                                <span className="capitalize">{document.status.replace("-", " ")}</span>
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <div className="flex space-x-1">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="h-8 w-8 p-0 bg-transparent"
                                  onClick={() => {
                                    setSelectedDocument(document)
                                    setShowViewDialog(true)
                                  }}
                                >
                                  <Eye className="h-4 w-4" />
                                </Button>
                                <Button size="sm" variant="outline" className="h-8 w-8 p-0 bg-transparent">
                                  <Download className="h-4 w-4" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
          <PaginationControls
            currentPage={categoryPage}
            totalPages={totalCategoryPages}
            onPageChange={setCategoryPage}
            label="categories"
          />
        </TabsContent>

        <TabsContent value="expiry" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <AlertTriangle className="h-5 w-5 text-orange-600" />
                <span>Expiring Soon ({expiringDocuments.length})</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Document</TableHead>
                      <TableHead>Employee</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead>Expiry Date</TableHead>
                      <TableHead>Days Left</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginatedExpiringDocuments.map((document) => {
                      const expiry = document.expiryDate ? new Date(document.expiryDate as unknown as string) : new Date()
                      const daysLeft = Math.ceil((expiry.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24))
                      return (
                        <TableRow key={document.id}>
                          <TableCell>
                            <div className="flex items-center space-x-3">
                              {getFileIcon(document.type)}
                              <div>
                                <p className="font-medium text-sm">{document.name}</p>
                                <p className="text-xs text-gray-500">{document.size}</p>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center space-x-2">
                              <Avatar className="h-6 w-6">
                                <AvatarFallback className="bg-indigo-100 text-indigo-600 text-xs">
                                  {document.employeeName
                                    .split(" ")
                                    .map((n: string) => n[0])
                                    .join("")}
                                </AvatarFallback>
                              </Avatar>
                              <span className="text-sm">{document.employeeName}</span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant="outline"
                              className={
                                categories.find((c) => c.id === document.category)?.color || "bg-gray-100 text-gray-800"
                              }
                            >
                              {categories.find((c) => c.id === document.category)?.name}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-sm">
                            {document.expiryDate ? formatDate(document.expiryDate as unknown as string) : "No expiry"}
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant="outline"
                              className={daysLeft <= 7 ? "bg-red-100 text-red-800" : "bg-orange-100 text-orange-800"}
                            >
                              {daysLeft} days
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <div className="flex space-x-1">
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-8 w-8 p-0 bg-transparent"
                                onClick={() => {
                                  setSelectedDocument(document)
                                  setShowViewDialog(true)
                                }}
                              >
                                <Eye className="h-4 w-4" />
                              </Button>
                              <Button size="sm" variant="outline" className="h-8 w-8 p-0 bg-transparent">
                                <Download className="h-4 w-4" />
                              </Button>
                              <Button
                                size="sm"
                                className="bg-emerald-600 hover:bg-emerald-700"
                                onClick={async () => {
                                  try {
                                    const companyId = getEmployerId()
                                    const url = `${API_BASE_URL}/documents/${encodeURIComponent(document.id)}/send-expiry-email${companyId ? `?company_id=${encodeURIComponent(companyId)}` : ""}`
                                    const res = await fetch(url, { method: "POST", credentials: "include" })
                                    const json = await res.json()
                                    alert(json?.message || (json?.success ? "Email sent" : "Failed"))
                                  } catch (e) {
                                    alert("Failed to send email")
                                  }
                                }}
                              >
                                Send Email
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              </div>
              <PaginationControls
                currentPage={expiryPage}
                totalPages={totalExpiryPages}
                onPageChange={setExpiryPage}
                label="expiring documents"
              />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Upload Document Dialog */}
      <Dialog open={showUploadDialog} onOpenChange={setShowUploadDialog}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle className="flex items-center space-x-2">
              <Upload className="h-5 w-5 text-indigo-600" />
              <span>Upload Document</span>
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="employee">Employee</Label>
              <Select
                value={uploadForm.employeeId}
                onValueChange={(value) => setUploadForm({ ...uploadForm, employeeId: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select employee" />
                </SelectTrigger>
                <SelectContent>
                  {employees.map((employee) => (
                    <SelectItem key={employee.id} value={employee.id.toString()}>
                      {employee.name} - {employee.department}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="category">Category</Label>
              <Select
                value={uploadForm.category}
                onValueChange={(value) => setUploadForm({ ...uploadForm, category: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((category) => (
                    <SelectItem key={category.id} value={category.id}>
                      {category.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="name">Document Name</Label>
              <Input
                id="name"
                value={uploadForm.name}
                onChange={(e) => setUploadForm({ ...uploadForm, name: e.target.value })}
                placeholder="Enter document name (optional)"
              />
            </div>
            <div>
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={uploadForm.description}
                onChange={(e) => setUploadForm({ ...uploadForm, description: e.target.value })}
                placeholder="Enter document description"
              />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="expiry">Expiry Date (optional)</Label>
                <Input
                  id="expiry"
                  type="date"
                  value={uploadForm.expiryDate}
                  onChange={(e) => setUploadForm({ ...uploadForm, expiryDate: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="access">Access Level</Label>
                <Select
                  value={uploadForm.accessLevel}
                  onValueChange={(value) => setUploadForm({ ...uploadForm, accessLevel: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {permissions.map((p) => (
                      <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <Label>Document File</Label>
              <div
                onDragOver={(e) => {
                  e.preventDefault()
                }}
                onDrop={(e) => {
                  e.preventDefault()
                  const file = e.dataTransfer.files?.[0]
                  if (file) setUploadFile(file)
                }}
                className="mt-2 border-2 border-dashed rounded-lg p-6 text-center hover:border-indigo-300"
              >
                <p className="text-sm text-gray-600">Drag & drop file here, or click to browse</p>
                <div className="mt-3">
                  <Input
                    type="file"
                    accept=".pdf,.doc,.docx,.xls,.xlsx,.csv,.jpg,.jpeg,.png"
                    onChange={(e) => {
                      const file = e.target.files?.[0]
                      if (file) setUploadFile(file)
                    }}
                    className="cursor-pointer"
                  />
                </div>
                {uploadFile && (
                  <p className="text-xs text-green-600 mt-2">Selected: {uploadFile.name}</p>
                )}
              </div>
            </div>
            <div className="flex space-x-2 pt-2">
              <Button onClick={handleUploadDocument} className="flex-1">
                <Upload className="h-4 w-4 mr-2" />
                Upload
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  setShowUploadDialog(false)
                  setUploadFile(null)
                }}
                className="flex-1 bg-transparent"
              >
                Cancel
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Add Category Dialog */}
      <Dialog open={showCategoryDialog} onOpenChange={setShowCategoryDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center space-x-2">
              <Upload className="h-5 w-5 text-indigo-600" />
              <span>Add Category</span>
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="category-name">Category Name</Label>
              <Input
                id="category-name"
                value={categoryForm.name}
                onChange={(e) => setCategoryForm({ ...categoryForm, name: e.target.value })}
                placeholder="Enter category name"
              />
            </div>
            <div>
              <Label htmlFor="category-description">Description</Label>
              <Textarea
                id="category-description"
                value={categoryForm.description}
                onChange={(e) => setCategoryForm({ ...categoryForm, description: e.target.value })}
                placeholder="Describe this category"
              />
            </div>
            <div className="flex space-x-2 pt-2">
              <Button onClick={handleAddCategory} className="flex-1">
                <Upload className="h-4 w-4 mr-2" />
                Add Category
              </Button>
              <Button
                variant="outline"
                onClick={() => setShowCategoryDialog(false)}
                className="flex-1 bg-transparent"
              >
                Cancel
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* View Document Dialog */}
      <Dialog open={showViewDialog} onOpenChange={setShowViewDialog}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle className="flex items-center space-x-2">
              <Eye className="h-5 w-5 text-indigo-600" />
              <span>Document Preview & Details</span>
            </DialogTitle>
          </DialogHeader>
          {selectedDocument && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Document Preview */}
                <div>
                  <Label className="text-sm font-medium text-gray-700 mb-2 block">Document Preview</Label>
                  <div className="border rounded-lg p-4 bg-gray-50 min-h-[300px] flex items-center justify-center">
                    {selectedDocument.type === "image" && selectedDocument.fileUrl ? (
                      <img src={selectedDocument.fileUrl} alt={selectedDocument.name} className="max-h-[420px] max-w-full object-contain" />
                    ) : selectedDocument.type === "pdf" && selectedDocument.fileUrl ? (
                      <iframe src={selectedDocument.fileUrl} title="Document preview" className="w-full h-[420px] rounded" />
                    ) : selectedDocument.type === "office" && selectedDocument.fileUrl ? (
                      <a href={selectedDocument.fileUrl} target="_blank" rel="noreferrer" className="text-indigo-600 text-sm underline">
                        Open in new tab (DOC/DOCX/PPT)
                      </a>
                    ) : (
                      <div className="text-center">
                        <FileText className="h-16 w-16 text-gray-400 mx-auto mb-2" />
                        <p className="text-sm text-gray-600">No preview available</p>
                        {selectedDocument.fileUrl && (
                          <a href={selectedDocument.fileUrl} target="_blank" rel="noreferrer" className="text-indigo-600 text-xs underline">
                            Open file
                          </a>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Document Details */}
                <div className="space-y-4">
                  <div className="grid grid-cols-1 gap-4">
                    <div>
                      <Label className="text-sm font-medium text-gray-700">Document Name</Label>
                      <p className="text-sm text-gray-900">{selectedDocument.name}</p>
                    </div>
                    <div>
                      <Label className="text-sm font-medium text-gray-700">Employee</Label>
                      <p className="text-sm text-gray-900">{selectedDocument.employeeName}</p>
                    </div>
                    <div>
                      <Label className="text-sm font-medium text-gray-700">Category</Label>
                      <p className="text-sm text-gray-900">
                        {categories.find((c) => c.id === selectedDocument.category)?.name}
                      </p>
                    </div>
                    <div>
                      <Label className="text-sm font-medium text-gray-700">Upload Date</Label>
                      <p className="text-sm text-gray-900">{formatDate(selectedDocument.uploadDate)}</p>
                    </div>
                    <div>
                      <Label className="text-sm font-medium text-gray-700">Expiry Date</Label>
                      <p className="text-sm text-gray-900">
                        {selectedDocument.expiryDate ? formatDate(selectedDocument.expiryDate) : "No expiry"}
                      </p>
                    </div>
                    <div>
                      <Label className="text-sm font-medium text-gray-700">Access Level</Label>
                      <p className="text-sm text-gray-900">
                        {getAccessLevelName(selectedDocument.accessLevel)}
                      </p>
                    </div>
                    <div>
                      <Label className="text-sm font-medium text-gray-700">Verification Status</Label>
                      <div className="flex items-center space-x-2 mt-1">
                        <Badge
                          variant="outline"
                          className={getVerificationStatusColor(selectedDocument.verificationStatus)}
                        >
                          {getVerificationStatusIcon(selectedDocument.verificationStatus)}
                          <span className="capitalize">{selectedDocument.verificationStatus}</span>
                        </Badge>
                        <span className="text-xs text-gray-500">
                          {(() => {
                            const name = selectedDocument.verifiedBy || resolveVerifiedByName(selectedDocument.verified_by || selectedDocument.verifiedById)
                            return name ? `by ${name}` : ""
                          })()}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-gray-700">Description</Label>
                    <p className="text-sm text-gray-900">{selectedDocument.description}</p>
                  </div>
                  {selectedDocument.verificationNotes && (
                    <div>
                      <Label className="text-sm font-medium text-gray-700">Verification Notes</Label>
                      <p className="text-sm text-gray-900">{selectedDocument.verificationNotes}</p>
                    </div>
                  )}
                </div>
              </div>
              <div className="flex space-x-2 pt-4 border-t">
                <Button className="flex-1">
                  <Download className="h-4 w-4 mr-2" />
                  Download
                </Button>
                <Button variant="outline" className="flex-1 bg-transparent">
                  <Edit className="h-4 w-4 mr-2" />
                  Edit
                </Button>
                {selectedDocument.verificationStatus === "pending" && (
                  <Button
                    variant="outline"
                    className="flex-1 bg-transparent"
                    onClick={() => {
                      setVerificationForm({
                        verifier: "",
                        category: selectedDocument.category,
                        description: selectedDocument.description,
                        status: "pending",
                        notes: "",
                      })
                      setShowViewDialog(false)
                      setShowVerificationDialog(true)
                    }}
                  >
                    <Shield className="h-4 w-4 mr-2" />
                    Verify
                  </Button>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={showVerificationDialog} onOpenChange={setShowVerificationDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center space-x-2">
              <Shield className="h-5 w-5 text-indigo-600" />
              <span>Verify Document</span>
            </DialogTitle>
          </DialogHeader>
          {selectedDocument && (
            <div className="space-y-4">
              <div className="p-4 bg-gray-50 rounded-lg">
                <div className="flex items-center space-x-3">
                  {getFileIcon(selectedDocument.type)}
                  <div>
                    <p className="font-medium text-sm">{selectedDocument.name}</p>
                    <p className="text-xs text-gray-600">
                      {selectedDocument.employeeName} • Uploaded: {formatDate(selectedDocument.uploadDate)}
                    </p>
                  </div>
                </div>
              </div>

              <div>
                <Label htmlFor="verifier">Who is verifying this document?</Label>
                <Select
                  value={verificationForm.verifier}
                  onValueChange={(value) => setVerificationForm({ ...verificationForm, verifier: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select verifier" />
                  </SelectTrigger>
                  <SelectContent>
                    {employees.map((employee) => (
                      <SelectItem key={employee.id} value={employee.name}>
                        {employee.name} - {employee.department}
                      </SelectItem>
                    ))}
                    <SelectItem value="HR Admin">HR Admin</SelectItem>
                    <SelectItem value="Manager">Manager</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="category">Category Access</Label>
                <Select
                  value={verificationForm.category}
                  onValueChange={(value) => setVerificationForm({ ...verificationForm, category: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((category) => (
                      <SelectItem key={category.id} value={category.id}>
                        {category.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              

              <div>
                <Label htmlFor="notes">Verification Notes</Label>
                <Textarea
                  id="notes"
                  value={verificationForm.notes}
                  onChange={(e) => setVerificationForm({ ...verificationForm, notes: e.target.value })}
                  placeholder="Add verification notes or comments..."
                />
              </div>

              <div className="flex space-x-2 pt-4">
                <Button onClick={async () => {
                  if (!selectedDocument) return
                  try {
                    const companyId = getEmployerId()
                    const url = `${API_BASE_URL}/documents/${encodeURIComponent(selectedDocument.id)}/verify${companyId ? `?company_id=${encodeURIComponent(companyId)}` : ""}`
                    await fetch(url, {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      credentials: "include",
                      body: JSON.stringify({ status: "verified", verified_by: companyId, verification_description: verificationForm.notes || null }),
                    })
                    handleVerifyDocument()
                  } catch (e) {
                    // ignore
                  }
                }} className="flex-1">
                  <UserCheck className="h-4 w-4 mr-2" />
                  Approve & Verify
                </Button>
                <Button variant="destructive" onClick={async () => {
                  if (!selectedDocument) return
                  try {
                    const companyId = getEmployerId()
                    const url = `${API_BASE_URL}/documents/${encodeURIComponent(selectedDocument.id)}/verify${companyId ? `?company_id=${encodeURIComponent(companyId)}` : ""}`
                    await fetch(url, {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      credentials: "include",
                      body: JSON.stringify({ status: "rejected", verified_by: companyId, verification_description: verificationForm.notes || null }),
                    })
                    handleRejectDocument()
                  } catch (e) {
                    // ignore
                  }
                }} className="flex-1">
                  <AlertTriangle className="h-4 w-4 mr-2" />
                  Reject
                </Button>
              </div>
              <Button
                variant="outline"
                onClick={() => setShowVerificationDialog(false)}
                className="w-full bg-transparent"
              >
                Cancel
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Edit Document Dialog */}
      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center space-x-2">
              <Edit className="h-5 w-5 text-indigo-600" />
              <span>Edit Document</span>
            </DialogTitle>
          </DialogHeader>
          {selectedDocument && (
            <div className="space-y-4">
              <div>
                <Label htmlFor="edit-name">Document Name</Label>
                <Input
                  id="edit-name"
                  value={selectedDocument.name}
                  onChange={(e) => setSelectedDocument({ ...selectedDocument, name: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="edit-description">Description</Label>
                <Textarea
                  id="edit-description"
                  value={selectedDocument.description}
                  onChange={(e) => setSelectedDocument({ ...selectedDocument, description: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="edit-file">Replace Document File (Optional)</Label>
                <div
                  className="mt-2 border-2 border-dashed rounded-lg p-4 text-center hover:border-indigo-300"
                  onDragOver={(e) => {
                    e.preventDefault()
                  }}
                  onDrop={(e) => {
                    e.preventDefault()
                    const file = e.dataTransfer.files?.[0]
                    if (file) {
                      setSelectedDocument({ ...selectedDocument, newFile: file })
                    }
                  }}
                >
                  <p className="text-sm text-gray-600">Drag & drop a file here, or click to choose</p>
                  <Input
                    id="edit-file"
                    type="file"
                    accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                    onChange={(e) => {
                      const file = e.target.files?.[0]
                      if (file) {
                        setSelectedDocument({ ...selectedDocument, newFile: file })
                      }
                    }}
                    className="cursor-pointer"
                  />
                  {selectedDocument.newFile && (
                    <p className="text-sm text-green-600 mt-1">New file selected: {selectedDocument.newFile.name}</p>
                  )}
                  <p className="text-xs text-gray-500 mt-1">Current file: {selectedDocument.file?.name || "No file"}</p>
                </div>
              </div>
              <div>
                <Label htmlFor="edit-expiry">Expiry Date</Label>
                <Input
                  id="edit-expiry"
                  type="date"
                  value={selectedDocument.expiryDate || ""}
                  onChange={(e) => setSelectedDocument({ ...selectedDocument, expiryDate: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="edit-access">Access Level</Label>
                <Select
                  value={String(selectedDocument.accessLevel || "")}
                  onValueChange={(value) => setSelectedDocument({ ...selectedDocument, accessLevel: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {permissions.map((p) => (
                      <SelectItem key={p.id} value={String(p.id)}>{p.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex space-x-2 pt-4">
                <Button onClick={async () => {
                  try {
                    const companyId = getEmployerId()
                    const url = `${API_BASE_URL}/documents/${encodeURIComponent(selectedDocument.id)}/update${companyId ? `?company_id=${encodeURIComponent(companyId)}` : ""}`
                    // Use multipart if a new file is selected
                    if (selectedDocument.newFile) {
                      const form = new FormData()
                      form.append("name", selectedDocument.name || "")
                      form.append("description", selectedDocument.description || "")
                      if (selectedDocument.expiryDate) form.append("expiry_date", selectedDocument.expiryDate)
                      if (selectedDocument.accessLevel) form.append("access_level", String(selectedDocument.accessLevel))
                      form.append("file", selectedDocument.newFile)
                      await fetch(url, { method: "POST", body: form, credentials: "include" })
                    } else {
                      await fetch(url, {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        credentials: "include",
                        body: JSON.stringify({
                          name: selectedDocument.name,
                          description: selectedDocument.description,
                          expiry_date: selectedDocument.expiryDate || null,
                          access_level: selectedDocument.accessLevel,
                        }),
                      })
                    }
                    handleUpdateDocument()
                  } catch (e) {
                    // ignore
                  }
                }} className="flex-1">
                  <Save className="h-4 w-4 mr-2" />
                  Save Changes
                </Button>
                <Button variant="outline" onClick={() => setShowEditDialog(false)} className="bg-transparent">
                  Cancel
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
