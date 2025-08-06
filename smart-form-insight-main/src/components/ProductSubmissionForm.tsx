import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { FormStep } from "./form/FormStep";
import { FormNavigation } from "./form/FormNavigation";
import { useToast } from "@/hooks/use-toast";

interface Question {
  id: string;
  category: string;
  question_text: string;
  question_type: string;
  options?: string[];
  required: boolean;
  order_index: number;
}

interface FormData {
  [questionId: string]: any;
}

export const ProductSubmissionForm = () => {
  const [currentStep, setCurrentStep] = useState(0);
  const [formData, setFormData] = useState<FormData>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch questions from database
  const { data: questions = [], isLoading } = useQuery({
    queryKey: ["questions"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("questions")
        .select("*")
        .order("order_index");
      
      if (error) throw error;
      return data as Question[];
    },
  });

  // Group questions by category
  const questionCategories = questions.reduce((acc, question) => {
    if (!acc[question.category]) {
      acc[question.category] = [];
    }
    acc[question.category].push(question);
    return acc;
  }, {} as Record<string, Question[]>);

  const categories = Object.keys(questionCategories);
  const currentCategory = categories[currentStep];
  const currentQuestions = questionCategories[currentCategory] || [];

  // Submit product mutation
  const submitProductMutation = useMutation({
    mutationFn: async (productData: any) => {
      const { data: product, error: productError } = await supabase
        .from("products")
        .insert(productData)
        .select()
        .single();

      if (productError) throw productError;

      // Save individual form responses
      const responses = Object.entries(formData).map(([questionId, value]) => ({
        product_id: product.id,
        question_id: questionId,
        response_value: JSON.stringify(value),
      }));

      const { error: responsesError } = await supabase
        .from("form_responses")
        .insert(responses);

      if (responsesError) throw responsesError;

      return product;
    },
    onSuccess: () => {
      toast({
        title: "Success!",
        description: "Your product submission has been received.",
      });
      queryClient.invalidateQueries({ queryKey: ["products"] });
      // Reset form
      setFormData({});
      setCurrentStep(0);
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to submit product. Please try again.",
        variant: "destructive",
      });
      console.error("Submission error:", error);
    },
  });

  const handleInputChange = (questionId: string, value: any) => {
    setFormData(prev => ({
      ...prev,
      [questionId]: value
    }));
  };

  const canProceedToNext = () => {
    return currentQuestions.every(question => {
      if (!question.required) return true;
      const value = formData[question.id];
      return value !== undefined && value !== "" && value !== null;
    });
  };

  const handleNext = () => {
    if (currentStep < categories.length - 1) {
      setCurrentStep(prev => prev + 1);
    }
  };

  const handlePrevious = () => {
    if (currentStep > 0) {
      setCurrentStep(prev => prev - 1);
    }
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    
    // Extract product data from form responses
    const productData = {
      name: formData[questions.find(q => q.question_text.includes("product name"))?.id || ""] || "",
      company: formData[questions.find(q => q.question_text.includes("company"))?.id || ""] || "",
      category: formData[questions.find(q => q.question_text.includes("category"))?.id || ""] || "",
      description: formData[questions.find(q => q.question_text.includes("description"))?.id || ""],
      manufacturing_location: formData[questions.find(q => q.question_text.includes("manufactured"))?.id || ""],
      ingredients: { raw: formData[questions.find(q => q.question_text.includes("ingredients"))?.id || ""] },
      sustainability_practices: { raw: formData[questions.find(q => q.question_text.includes("sustainability"))?.id || ""] },
      certifications: Array.isArray(formData[questions.find(q => q.question_text.includes("certifications"))?.id || ""]) 
        ? formData[questions.find(q => q.question_text.includes("certifications"))?.id || ""] 
        : [],
      supply_chain_info: { raw: formData[questions.find(q => q.question_text.includes("supply chain"))?.id || ""] },
    };

    await submitProductMutation.mutateAsync(productData);
    setIsSubmitting(false);
  };

  const progress = ((currentStep + 1) / categories.length) * 100;

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">Loading form...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-4">
      <div className="max-w-4xl mx-auto">
        <Card>
          <CardHeader>
            <CardTitle className="text-2xl text-center">Product Transparency Submission</CardTitle>
            <div className="space-y-2">
              <div className="flex justify-between text-sm text-muted-foreground">
                <span>Step {currentStep + 1} of {categories.length}</span>
                <span>{Math.round(progress)}% Complete</span>
              </div>
              <Progress value={progress} className="w-full" />
            </div>
          </CardHeader>
          
          <CardContent className="space-y-6">
            <div className="mb-6">
              <h3 className="text-xl font-semibold mb-4 capitalize">
                {currentCategory?.replace(/_/g, " ")} Information
              </h3>
            </div>

            <FormStep
              questions={currentQuestions}
              formData={formData}
              onInputChange={handleInputChange}
            />

            <FormNavigation
              currentStep={currentStep}
              totalSteps={categories.length}
              canProceedToNext={canProceedToNext()}
              isSubmitting={isSubmitting}
              onPrevious={handlePrevious}
              onNext={handleNext}
              onSubmit={handleSubmit}
            />
          </CardContent>
        </Card>
      </div>
    </div>
  );
};