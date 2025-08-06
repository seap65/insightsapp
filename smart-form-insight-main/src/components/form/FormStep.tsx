import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";

interface Question {
  id: string;
  question_text: string;
  question_type: string;
  options?: string[];
  required: boolean;
}

interface FormStepProps {
  questions: Question[];
  formData: Record<string, any>;
  onInputChange: (questionId: string, value: any) => void;
}

export const FormStep = ({ questions, formData, onInputChange }: FormStepProps) => {
  const renderInput = (question: Question) => {
    const value = formData[question.id] || "";

    switch (question.question_type) {
      case "text":
        return (
          <Input
            value={value}
            onChange={(e) => onInputChange(question.id, e.target.value)}
            placeholder="Enter your answer..."
          />
        );

      case "textarea":
        return (
          <Textarea
            value={value}
            onChange={(e) => onInputChange(question.id, e.target.value)}
            placeholder="Enter your answer..."
            rows={4}
          />
        );

      case "select":
        const options = question.options || [];
        return (
          <Select
            value={value}
            onValueChange={(selectedValue) => onInputChange(question.id, selectedValue)}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select an option..." />
            </SelectTrigger>
            <SelectContent>
              {options.map((option) => (
                <SelectItem key={option} value={option}>
                  {option}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        );

      case "multiselect":
        const multiselectOptions = question.options || [];
        const selectedValues = Array.isArray(value) ? value : [];
        
        return (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              {multiselectOptions.map((option) => (
                <div key={option} className="flex items-center space-x-2">
                  <Checkbox
                    id={`${question.id}-${option}`}
                    checked={selectedValues.includes(option)}
                    onCheckedChange={(checked) => {
                      if (checked) {
                        onInputChange(question.id, [...selectedValues, option]);
                      } else {
                        onInputChange(question.id, selectedValues.filter((v) => v !== option));
                      }
                    }}
                  />
                  <Label htmlFor={`${question.id}-${option}`} className="text-sm">
                    {option}
                  </Label>
                </div>
              ))}
            </div>
            {selectedValues.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-3">
                {selectedValues.map((selectedValue) => (
                  <Badge key={selectedValue} variant="secondary">
                    {selectedValue}
                  </Badge>
                ))}
              </div>
            )}
          </div>
        );

      case "number":
        return (
          <Input
            type="number"
            value={value}
            onChange={(e) => onInputChange(question.id, e.target.value)}
            placeholder="Enter a number..."
          />
        );

      case "boolean":
        return (
          <div className="flex items-center space-x-2">
            <Checkbox
              id={question.id}
              checked={value === true}
              onCheckedChange={(checked) => onInputChange(question.id, checked)}
            />
            <Label htmlFor={question.id}>Yes</Label>
          </div>
        );

      default:
        return (
          <Input
            value={value}
            onChange={(e) => onInputChange(question.id, e.target.value)}
            placeholder="Enter your answer..."
          />
        );
    }
  };

  return (
    <div className="space-y-6">
      {questions.map((question) => (
        <div key={question.id} className="space-y-2">
          <Label htmlFor={question.id} className="text-base font-medium">
            {question.question_text}
            {question.required && <span className="text-destructive ml-1">*</span>}
          </Label>
          {renderInput(question)}
        </div>
      ))}
    </div>
  );
};