"use client"

import { useState, useEffect } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { FileText, Plus, Edit, Trash2, Eye, Calendar, User, TrendingUp, Search, Upload, Wand2, Loader2 } from "lucide-react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"

// API Base URL - adjust based on your backend
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080'

interface BlogCategory {
  id: number
  name: string
  slug: string
  description?: string
}

interface BlogPost {
  id: number
  title: string
  slug: string
  summary?: string
  content: string
  excerpt?: string
  keywords?: string
  category_id: number
  category_name?: string
  image_default?: string
  image_small?: string
  is_approved: 'YES' | 'NO'
  status: 'draft' | 'published' | 'archived'
  views_count: number
  likes_count: number
  user_id?: number
  emp_id?: number
  seeker_id?: number
  created_at: string
  published_at?: string
  author_name?: string
}

interface BlogStats {
  totalPosts: number
  published: number
  drafts: number
  totalViews: number
}

export default function BlogsPage() {
  const [activeTab, setActiveTab] = useState("published")
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [searchTerm, setSearchTerm] = useState("")
  const [isLoading, setIsLoading] = useState(true)
  const [blogs, setBlogs] = useState<BlogPost[]>([])
  const [categories, setCategories] = useState<BlogCategory[]>([])
  const [error, setError] = useState<string | null>(null)
  const [stats, setStats] = useState<BlogStats>({ totalPosts: 0, published: 0, drafts: 0, totalViews: 0 })

  const [newBlog, setNewBlog] = useState({
    title: "",
    category_id: "",
    content: "",
    excerpt: "",
    summary: "",
    tags: "",
    keywords: "",
    image: null as File | null,
    status: "draft" as "draft" | "published" | "archived",
  })
  const [isGeneratingContent, setIsGeneratingContent] = useState(false)
  const [imagePreview, setImagePreview] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isPreviewOpen, setIsPreviewOpen] = useState(false)
  const [previewBlog, setPreviewBlog] = useState<BlogPost | null>(null)

  const onPreview = (post: BlogPost) => {
    setPreviewBlog(post)
    setIsPreviewOpen(true)
  }

  const getImageUrl = (path?: string) => {
    if (!path) return null
    if (path.startsWith('http://') || path.startsWith('https://')) return path
    return `${API_BASE_URL}/${path.replace(/^\/+/, '')}`
  }

  // API Functions
  const fetchBlogs = async () => {
    try {
      console.log('Fetching blogs from:', `${API_BASE_URL}/api/blogs/employer`)
      
      const response = await fetch(`${API_BASE_URL}/api/blogs/employer`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          // Add authentication header if needed
          // 'Authorization': `Bearer ${token}`
        },
        credentials: 'include', // Include cookies for session auth
      })
      
      console.log('Response status:', response.status)
      console.log('Response headers:', response.headers)
      
      if (!response.ok) {
        const errorText = await response.text()
        console.error('Response error:', errorText)
        throw new Error(`Failed to fetch blogs: ${response.status} ${response.statusText}`)
      }
      
      const data = await response.json()
      console.log('Blogs data:', data)
      setBlogs(data.data || [])
      
      // Show message if no blogs found
      if (data.data && data.data.length === 0) {
        console.log('No blogs found for this employer')
      }
    } catch (error) {
      console.error('Error fetching blogs:', error)
      setError(`Failed to load blogs: ${error instanceof Error ? error.message : 'Unknown error'}`)
    } finally {
      setIsLoading(false)
    }
  }

  const fetchCategories = async () => {
    try {
      console.log('Fetching categories from:', `${API_BASE_URL}/api/blogs/categories`)
      
      const response = await fetch(`${API_BASE_URL}/api/blogs/categories`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
      })
      
      if (!response.ok) {
        const errorText = await response.text()
        console.error('Categories response error:', errorText)
        throw new Error(`Failed to fetch categories: ${response.status} ${response.statusText}`)
      }
      
      const data = await response.json()
      console.log('Categories data:', data)
      setCategories(data.data || [])
    } catch (error) {
      console.error('Error fetching categories:', error)
      setError(`Failed to load categories: ${error instanceof Error ? error.message : 'Unknown error'}`)
    }
  }

  const fetchStats = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/blogs/stats`, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
      })
      if (!response.ok) {
        const t = await response.text()
        throw new Error(`Failed to fetch stats: ${response.status} ${t}`)
      }
      const data = await response.json()
      if (data && data.data) {
        setStats(data.data)
      }
    } catch (err) {
      console.error('Error fetching stats:', err)
    }
  }

  const createBlog = async (blogData: any) => {
    try {
      const formData = new FormData()
      formData.append('title', blogData.title)
      formData.append('category_id', blogData.category_id)
      formData.append('content', blogData.content)
      formData.append('excerpt', blogData.excerpt)
      formData.append('summary', blogData.summary)
      formData.append('keywords', blogData.keywords)
      formData.append('status', blogData.status)
      formData.append('tags', blogData.tags)
      
      if (blogData.image) {
        formData.append('image', blogData.image)
      }

      const response = await fetch(`${API_BASE_URL}/api/blogs`, {
        method: 'POST',
        body: formData,
        // Don't set Content-Type header for FormData
      })
      
      if (!response.ok) {
        throw new Error('Failed to create blog')
      }
      
      const data = await response.json()
      return data
    } catch (error) {
      console.error('Error creating blog:', error)
      throw error
    }
  }

  // Load data on component mount
  useEffect(() => {
    fetchBlogs()
    fetchCategories()
    fetchStats()
  }, [])

  const handleInputChange = (field: string, value: string) => {
    setNewBlog((prev) => ({ ...prev, [field]: value }))
  }

  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) {
      setNewBlog((prev) => ({ ...prev, image: file }))
      const reader = new FileReader()
      reader.onload = (e) => {
        setImagePreview(e.target?.result as string)
      }
      reader.readAsDataURL(file)
    }
  }

  const handleAIGenerateContent = async () => {
    if (!newBlog.title || !newBlog.category_id) {
      alert("Please provide a title and category before generating content")
      return
    }

    const selectedCategory = categories.find(cat => cat.id.toString() === newBlog.category_id)
    const categoryName = selectedCategory?.name || 'the selected topic'

    setIsGeneratingContent(true)
    try {
      const formData = new FormData()
      formData.append('title', newBlog.title)
      formData.append('category', categoryName)

      const res = await fetch(`${API_BASE_URL}/api/blogs/ai-generate`, {
        method: 'POST',
        body: formData,
        credentials: 'include',
      })

      if (!res.ok) {
        const t = await res.text()
        throw new Error(`AI generate failed: ${res.status} ${t}`)
      }

      const data = await res.json()
      const ai = data.data || {}
      setNewBlog((prev) => ({
        ...prev,
        content: ai.content || prev.content,
        excerpt: ai.excerpt || prev.excerpt,
        summary: ai.summary || prev.summary,
      }))
    } catch (error) {
      console.error('Error generating content:', error)
      alert('Failed to generate content. Please try again.')
    } finally {
      setIsGeneratingContent(false)
    }
  }

  const handleCreateBlog = async () => {
    if (!newBlog.title || !newBlog.category_id) {
      alert("Please fill in all required fields")
      return
    }

    setIsSubmitting(true)
    try {
      await createBlog(newBlog)
      alert("Blog post created successfully!")
    setIsDialogOpen(false)
      
    // Reset form
    setNewBlog({
      title: "",
        category_id: "",
      content: "",
      excerpt: "",
        summary: "",
      tags: "",
        keywords: "",
        image: null,
      status: "draft",
    })
      setImagePreview(null)
      
      // Refresh blogs list
      await fetchBlogs()
    } catch (error) {
      console.error("Error creating blog:", error)
      alert("Failed to create blog post. Please try again.")
    } finally {
      setIsSubmitting(false)
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "published":
        return "bg-green-100 text-green-800"
      case "draft":
        return "bg-yellow-100 text-yellow-800"
      case "archived":
        return "bg-gray-100 text-gray-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const filterBlogs = (status: string) => {
    return blogs.filter((blog) => blog.status === status)
  }

  // Fixed filter function with proper null checks
  const filteredBlogs = (status?: string) => {
    return blogs.filter((blog) => {
      const title = blog?.title || ""
      const category = blog?.category_name || ""
      const author = blog?.author_name || ""
      const blogStatus = blog?.status || ""

      const matchesSearch =
        title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        category.toLowerCase().includes(searchTerm.toLowerCase()) ||
        author.toLowerCase().includes(searchTerm.toLowerCase())

      const matchesStatus = status ? blogStatus === status : true

      return matchesSearch && matchesStatus
    })
  }

  const BlogCard = ({ blog }: { blog: BlogPost }) => (
    <Card className="hover:shadow-md transition-shadow">
      <CardContent className="p-6">
        <div className="flex items-start justify-between mb-4">
          <div className="flex-1">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">{blog.title}</h3>
            <p className="text-sm text-gray-600 mb-3">{blog.excerpt || blog.summary}</p>
            <div className="flex items-center space-x-4 text-xs text-gray-500">
              <span className="flex items-center">
                <User className="h-3 w-3 mr-1" />
                {blog.author_name || 'Unknown Author'}
              </span>
              {blog.published_at && (
                <span className="flex items-center">
                  <Calendar className="h-3 w-3 mr-1" />
                  {new Date(blog.published_at).toLocaleDateString()}
                </span>
              )}
              <Badge variant="outline" className="text-xs">
                {blog.category_name || 'Uncategorized'}
              </Badge>
            </div>
          </div>
          <Badge variant="outline" className={getStatusColor(blog.status)}>
            {blog.status}
          </Badge>
        </div>

        {blog.status === "published" && (
          <div className="flex items-center space-x-4 text-sm text-gray-600 mb-4">
            <span className="flex items-center">
              <Eye className="h-4 w-4 mr-1" />
              {blog.views_count} views
            </span>
            <span className="flex items-center">
              <TrendingUp className="h-4 w-4 mr-1" />
              {blog.likes_count} likes
            </span>
          </div>
        )}

        <div className="flex space-x-2">
          <Button
            variant="outline"
            size="sm"
            className="text-emerald-600 border-emerald-600 hover:bg-emerald-50 bg-transparent"
          >
            <Edit className="h-3 w-3 mr-1" />
            Edit
          </Button>
          <Button variant="outline" size="sm" onClick={() => onPreview(blog)}>
            <Eye className="h-3 w-3 mr-1" />
            Preview
          </Button>
          <Button variant="outline" size="sm" className="text-red-600 border-red-600 hover:bg-red-50 bg-transparent">
            <Trash2 className="h-3 w-3 mr-1" />
            Delete
          </Button>
        </div>
      </CardContent>
    </Card>
  )

  if (isLoading) {
    return (
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-emerald-600" />
          <span className="ml-2 text-gray-600">Loading blogs...</span>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="text-center py-12">
          <p className="text-red-600 mb-4">{error}</p>
          <Button onClick={() => { setError(null); fetchBlogs(); fetchCategories(); }}>
            Try Again
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-4 sm:space-y-0">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Blog Management</h1>
          <p className="text-gray-600">Create and manage your company blog posts</p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button className="bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-700 hover:to-green-700">
              <Plus className="h-4 w-4 mr-2" />
              Create New Post
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Create New Blog Post</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="title">Title</Label>
                  <Input
                    id="title"
                    value={newBlog.title}
                    onChange={(e) => handleInputChange("title", e.target.value)}
                    placeholder="Enter blog post title"
                  />
                </div>
                <div>
                  <Label htmlFor="category">Category</Label>
                  <Select value={newBlog.category_id} onValueChange={(value) => handleInputChange("category_id", value)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map((category) => (
                        <SelectItem key={category.id} value={category.id.toString()}>
                          {category.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div>
                <Label htmlFor="summary">Summary</Label>
                <Textarea
                  id="summary"
                  value={newBlog.summary}
                  onChange={(e) => handleInputChange("summary", e.target.value)}
                  placeholder="Brief summary of the blog post (for SEO and previews)"
                  rows={2}
                />
              </div>

              <div>
                <Label htmlFor="excerpt">Excerpt</Label>
                <Textarea
                  id="excerpt"
                  value={newBlog.excerpt}
                  onChange={(e) => handleInputChange("excerpt", e.target.value)}
                  placeholder="Brief description of the blog post"
                  rows={2}
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                <Label htmlFor="content">Content</Label>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleAIGenerateContent}
                    disabled={isGeneratingContent || !newBlog.title || !newBlog.category_id}
                    className="text-purple-600 border-purple-600 hover:bg-purple-50"
                  >
                    {isGeneratingContent ? (
                      <>
                        <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                        Generating...
                      </>
                    ) : (
                      <>
                        <Wand2 className="h-3 w-3 mr-1" />
                        AI Generate
                      </>
                    )}
                  </Button>
                </div>
                <Textarea
                  id="content"
                  value={newBlog.content}
                  onChange={(e) => handleInputChange("content", e.target.value)}
                  placeholder="Write your blog post content here..."
                  rows={12}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="tags">Tags</Label>
                  <Input
                    id="tags"
                    value={newBlog.tags}
                    onChange={(e) => handleInputChange("tags", e.target.value)}
                    placeholder="Enter tags separated by commas"
                  />
                </div>
                <div>
                  <Label htmlFor="keywords">Keywords</Label>
                  <Input
                    id="keywords"
                    value={newBlog.keywords}
                    onChange={(e) => handleInputChange("keywords", e.target.value)}
                    placeholder="Enter keywords separated by commas"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="image">Featured Image</Label>
                  <div className="space-y-2">
                    <Input
                      id="image"
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      className="file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-emerald-50 file:text-emerald-700 hover:file:bg-emerald-100"
                    />
                    {imagePreview && (
                      <div className="mt-2">
                        <img
                          src={imagePreview}
                          alt="Preview"
                          className="w-32 h-32 object-cover rounded-lg border"
                        />
                      </div>
                    )}
                  </div>
                </div>
                <div>
                  <Label htmlFor="status">Status</Label>
                  <Select value={newBlog.status} onValueChange={(value) => handleInputChange("status", value)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="draft">Draft</SelectItem>
                      <SelectItem value="published">Published</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="flex justify-end space-x-2">
                <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                  Cancel
                </Button>
                <Button
                  onClick={handleCreateBlog}
                  disabled={isSubmitting}
                  className="bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-700 hover:to-green-700"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Creating...
                    </>
                  ) : (
                    "Create Post"
                  )}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Search */}
      <Card>
        <CardContent className="p-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <Input
              placeholder="Search blog posts..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
        </CardContent>
      </Card>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <FileText className="h-8 w-8 text-blue-600" />
              <div>
                <p className="text-2xl font-bold text-gray-900">{stats.totalPosts}</p>
                <p className="text-sm text-gray-600">Total Posts</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Eye className="h-8 w-8 text-green-600" />
              <div>
                <p className="text-2xl font-bold text-gray-900">{stats.published}</p>
                <p className="text-sm text-gray-600">Published</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Edit className="h-8 w-8 text-yellow-600" />
              <div>
                <p className="text-2xl font-bold text-gray-900">{stats.drafts}</p>
                <p className="text-sm text-gray-600">Drafts</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <TrendingUp className="h-8 w-8 text-purple-600" />
              <div>
                <p className="text-2xl font-bold text-gray-900">{stats.totalViews}</p>
                <p className="text-sm text-gray-600">Total Views</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Blog Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="published">Published ({filterBlogs("published").length})</TabsTrigger>
          <TabsTrigger value="draft">Drafts ({filterBlogs("draft").length})</TabsTrigger>
          <TabsTrigger value="archived">Archived ({filterBlogs("archived").length})</TabsTrigger>
        </TabsList>

        <TabsContent value="published" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredBlogs("published").map((blog) => (
              <BlogCard key={blog.id} blog={blog} />
            ))}
          </div>
          {filteredBlogs("published").length === 0 && (
            <div className="text-center py-8 text-gray-500">
              <FileText className="h-12 w-12 mx-auto mb-4 text-gray-300" />
              <p>No published posts yet</p>
              <p className="text-sm mt-2">Create your first blog post to get started!</p>
            </div>
          )}
        </TabsContent>

        <TabsContent value="draft" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredBlogs("draft").map((blog) => (
              <BlogCard key={blog.id} blog={blog} />
            ))}
          </div>
          {filteredBlogs("draft").length === 0 && (
            <div className="text-center py-8 text-gray-500">
              <Edit className="h-12 w-12 mx-auto mb-4 text-gray-300" />
              <p>No draft posts</p>
              <p className="text-sm mt-2">Start writing a new blog post!</p>
            </div>
          )}
        </TabsContent>

        <TabsContent value="archived" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredBlogs("archived").map((blog) => (
              <BlogCard key={blog.id} blog={blog} />
            ))}
          </div>
          {filteredBlogs("archived").length === 0 && (
            <div className="text-center py-8 text-gray-500">
              <FileText className="h-12 w-12 mx-auto mb-4 text-gray-300" />
              <p>No archived posts</p>
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Preview Dialog */}
      <Dialog open={isPreviewOpen} onOpenChange={setIsPreviewOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Post Preview</DialogTitle>
          </DialogHeader>
          {previewBlog && (
            <div className="space-y-4">
              <div className="space-y-2">
                <h2 className="text-2xl font-bold text-gray-900">{previewBlog.title}</h2>
                <div className="flex flex-wrap items-center gap-3 text-sm text-gray-600">
                  <span className="flex items-center">
                    <User className="h-4 w-4 mr-1" />
                    {previewBlog.author_name || 'Unknown Author'}
                  </span>
                  {previewBlog.published_at && (
                    <span className="flex items-center">
                      <Calendar className="h-4 w-4 mr-1" />
                      {new Date(previewBlog.published_at).toLocaleDateString()}
                    </span>
                  )}
                  <Badge variant="outline">{previewBlog.category_name || 'Uncategorized'}</Badge>
                  <Badge variant="outline" className={getStatusColor(previewBlog.status)}>
                    {previewBlog.status}
                  </Badge>
                </div>
              </div>

              {getImageUrl(previewBlog.image_default) && (
                <img
                  src={getImageUrl(previewBlog.image_default) as string}
                  alt="Featured"
                  className="w-full max-h-80 object-cover rounded-md border"
                />
              )}

              {previewBlog.summary && (
                <p className="text-gray-700">{previewBlog.summary}</p>
              )}
              {previewBlog.excerpt && (
                <p className="text-gray-600 italic">{previewBlog.excerpt}</p>
              )}

              <div className="prose max-w-none whitespace-pre-wrap">
                {previewBlog.content}
              </div>

              {previewBlog.keywords && (
                <div className="text-sm text-gray-500">
                  <span className="font-medium">Keywords: </span>{previewBlog.keywords}
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
