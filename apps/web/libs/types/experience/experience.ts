import { LocalizedText, Media } from '../common';
import { ProjectSkill } from '../project/project';

export interface Experience {
	_id: string;
	company: string;
	companyLogo?: Media | null;
	companyImage?: Media | null;
	role: LocalizedText;
	location?: LocalizedText | null;
	startDate: string;
	endDate?: string | null;
	summary?: LocalizedText | null;
	responsibilities: LocalizedText[];
	achievements?: LocalizedText[];
	skills?: ProjectSkill[] | null;
	order?: number | null;
}
